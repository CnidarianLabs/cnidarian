/**
 * Browser API Routes
 *
 * Endpoints for managing browser sessions and performing browser automation.
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';

// ============================================================================
// Types
// ============================================================================

interface BrowserSession {
  id: string;
  agentId: string;
  state: 'active' | 'idle' | 'destroyed';
  currentUrl: string;
  history: string[];
  historyIndex: number;
  createdAt: string;
  lastActivityAt: string;
}

interface BrowserSessionManager {
  createSession(agentId: string): Promise<{ id: string }>;
  getSession(sessionId: string): BrowserSession | undefined;
  getSessionInfo(sessionId: string): BrowserSession | undefined;
  listSessions(agentId: string): BrowserSession[];
  destroySession(sessionId: string): Promise<void>;
}

// ============================================================================
// Mock Browser Session Manager
// ============================================================================

class MockBrowserSessionManager implements BrowserSessionManager {
  private sessions: Map<string, BrowserSession> = new Map();
  private nextId = 1;

  async createSession(agentId: string): Promise<{ id: string }> {
    const id = `browser-session-${this.nextId++}`;
    const session: BrowserSession = {
      id,
      agentId,
      state: 'active',
      currentUrl: 'about:blank',
      history: [],
      historyIndex: -1,
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };
    this.sessions.set(id, session);
    return { id };
  }

  getSession(sessionId: string): BrowserSession | undefined {
    return this.sessions.get(sessionId);
  }

  getSessionInfo(sessionId: string): BrowserSession | undefined {
    return this.sessions.get(sessionId);
  }

  listSessions(agentId: string): BrowserSession[] {
    return Array.from(this.sessions.values()).filter(
      (s) => s.agentId === agentId && s.state !== 'destroyed'
    );
  }

  async destroySession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.state = 'destroyed';
    }
  }

  // Mock navigation
  navigate(sessionId: string, url: string): { success: boolean; url: string; statusCode: number } {
    const session = this.sessions.get(sessionId);
    if (!session || session.state === 'destroyed') {
      return { success: false, url, statusCode: 404 };
    }

    // Trim forward history if we're not at the end
    if (session.historyIndex < session.history.length - 1) {
      session.history = session.history.slice(0, session.historyIndex + 1);
    }

    session.history.push(url);
    session.historyIndex++;
    session.currentUrl = url;
    session.lastActivityAt = new Date().toISOString();

    return { success: true, url, statusCode: 200 };
  }

  goBack(sessionId: string): { success: boolean; url: string } {
    const session = this.sessions.get(sessionId);
    if (!session || session.historyIndex <= 0) {
      return { success: false, url: session?.currentUrl || '' };
    }

    session.historyIndex--;
    session.currentUrl = session.history[session.historyIndex];
    session.lastActivityAt = new Date().toISOString();

    return { success: true, url: session.currentUrl };
  }

  goForward(sessionId: string): { success: boolean; url: string } {
    const session = this.sessions.get(sessionId);
    if (!session || session.historyIndex >= session.history.length - 1) {
      return { success: false, url: session?.currentUrl || '' };
    }

    session.historyIndex++;
    session.currentUrl = session.history[session.historyIndex];
    session.lastActivityAt = new Date().toISOString();

    return { success: true, url: session.currentUrl };
  }

  touchSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastActivityAt = new Date().toISOString();
    }
  }
}

// Singleton mock manager
const mockBrowserManager = new MockBrowserSessionManager();

// ============================================================================
// Validation Schemas
// ============================================================================

const navigateSchema = z.object({
  url: z.string().url(),
  waitUntil: z.enum(['load', 'domcontentloaded', 'networkidle']).optional(),
});

const clickSchema = z.object({
  selector: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

const typeSchema = z.object({
  selector: z.string(),
  text: z.string(),
  clear: z.boolean().optional(),
});

const screenshotSchema = z.object({
  fullPage: z.boolean().optional(),
});

const extractTextSchema = z.object({
  selector: z.string().optional(),
  maxLength: z.number().optional(),
});

// ============================================================================
// Route Handlers
// ============================================================================

export function createBrowserRoutes(): Router {
  const router = Router();

  // Create browser session for agent
  router.post('/agents/:agentId/browser/sessions', async (req: Request, res: Response) => {
    try {
      const { agentId } = req.params;
      const result = await mockBrowserManager.createSession(agentId);
      const session = mockBrowserManager.getSession(result.id);

      res.status(201).json(session);
    } catch (error) {
      res.status(500).json({
        error: 'Failed to create browser session',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // List browser sessions for agent
  router.get('/agents/:agentId/browser/sessions', (req: Request, res: Response) => {
    const { agentId } = req.params;
    const sessions = mockBrowserManager.listSessions(agentId);

    res.json({ sessions });
  });

  // Get browser session
  router.get('/browser/sessions/:sessionId', (req: Request, res: Response) => {
    const { sessionId } = req.params;
    const session = mockBrowserManager.getSession(sessionId);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(session);
  });

  // Delete browser session
  router.delete('/browser/sessions/:sessionId', async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      await mockBrowserManager.destroySession(sessionId);

      res.status(204).send();
    } catch (error) {
      res.status(500).json({
        error: 'Failed to destroy session',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Navigate
  router.post('/browser/sessions/:sessionId/navigate', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const { url, waitUntil } = navigateSchema.parse(req.body);

      const session = mockBrowserManager.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const result = mockBrowserManager.navigate(sessionId, url);

      // Mock screenshot data
      const screenshot = generateMockScreenshot(url);

      res.json({
        success: result.success,
        url: result.url,
        statusCode: result.statusCode,
        loadTime: Math.floor(Math.random() * 500) + 100,
        screenshot,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({
        error: 'Navigation failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Go back
  router.post('/browser/sessions/:sessionId/back', (req: Request, res: Response) => {
    const { sessionId } = req.params;

    const session = mockBrowserManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const result = mockBrowserManager.goBack(sessionId);
    const screenshot = generateMockScreenshot(result.url);

    res.json({
      success: result.success,
      url: result.url,
      screenshot,
    });
  });

  // Go forward
  router.post('/browser/sessions/:sessionId/forward', (req: Request, res: Response) => {
    const { sessionId } = req.params;

    const session = mockBrowserManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const result = mockBrowserManager.goForward(sessionId);
    const screenshot = generateMockScreenshot(result.url);

    res.json({
      success: result.success,
      url: result.url,
      screenshot,
    });
  });

  // Reload
  router.post('/browser/sessions/:sessionId/reload', (req: Request, res: Response) => {
    const { sessionId } = req.params;

    const session = mockBrowserManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    mockBrowserManager.touchSession(sessionId);
    const screenshot = generateMockScreenshot(session.currentUrl);

    res.json({
      success: true,
      url: session.currentUrl,
      screenshot,
    });
  });

  // Take screenshot
  router.post('/browser/sessions/:sessionId/screenshot', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const options = screenshotSchema.parse(req.body || {});

      const session = mockBrowserManager.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      mockBrowserManager.touchSession(sessionId);
      const screenshot = generateMockScreenshot(session.currentUrl);

      res.json({
        success: true,
        data: screenshot,
        format: 'png',
        width: 1280,
        height: options.fullPage ? 2000 : 720,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({ error: 'Screenshot failed' });
    }
  });

  // Click
  router.post('/browser/sessions/:sessionId/click', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const options = clickSchema.parse(req.body);

      const session = mockBrowserManager.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      mockBrowserManager.touchSession(sessionId);
      const screenshot = generateMockScreenshot(session.currentUrl);

      res.json({
        success: true,
        screenshot,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({ error: 'Click failed' });
    }
  });

  // Type
  router.post('/browser/sessions/:sessionId/type', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const options = typeSchema.parse(req.body);

      const session = mockBrowserManager.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      mockBrowserManager.touchSession(sessionId);

      res.json({
        success: true,
        selector: options.selector,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({ error: 'Type failed' });
    }
  });

  // Extract text
  router.post('/browser/sessions/:sessionId/extract/text', (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const options = extractTextSchema.parse(req.body || {});

      const session = mockBrowserManager.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      mockBrowserManager.touchSession(sessionId);

      // Mock text extraction
      const mockText = `
Page Title: ${extractDomain(session.currentUrl)}

This is mock extracted text from the page.
The browser is currently viewing: ${session.currentUrl}

Navigation:
- Home
- About
- Contact
- Products

Main Content:
Lorem ipsum dolor sit amet, consectetur adipiscing elit.
Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
      `.trim();

      const text = options.maxLength
        ? mockText.slice(0, options.maxLength)
        : mockText;

      res.json({
        success: true,
        text,
        length: text.length,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({ error: 'Text extraction failed' });
    }
  });

  // Extract links
  router.post('/browser/sessions/:sessionId/extract/links', (req: Request, res: Response) => {
    const { sessionId } = req.params;

    const session = mockBrowserManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    mockBrowserManager.touchSession(sessionId);

    // Mock link extraction
    const domain = extractDomain(session.currentUrl);
    const links = [
      { text: 'Home', href: `https://${domain}/`, isInternal: true },
      { text: 'About', href: `https://${domain}/about`, isInternal: true },
      { text: 'Contact', href: `https://${domain}/contact`, isInternal: true },
      { text: 'Google', href: 'https://google.com', isInternal: false },
      { text: 'GitHub', href: 'https://github.com', isInternal: false },
    ];

    res.json({
      success: true,
      links,
      count: links.length,
    });
  });

  return router;
}

// ============================================================================
// Helper Functions
// ============================================================================

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'example.com';
  }
}

function generateMockScreenshot(url: string): string {
  // Return a minimal valid PNG as base64
  // This is a 1x1 pixel transparent PNG
  // In production, this would be a real screenshot from Playwright
  return 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
}

export default createBrowserRoutes;
