/**
 * Cnidarian Browser Service
 *
 * REST API and WebSocket server for browser automation.
 * Runs inside Docker container with Playwright browsers.
 */

import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import { chromium, firefox, webkit, Browser, BrowserContext, Page } from 'playwright';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import path from 'path';

// ============================================================================
// Configuration
// ============================================================================

const PORT = parseInt(process.env.PORT || '3000', 10);
const MAX_CONTEXTS = parseInt(process.env.MAX_CONTEXTS || '10', 10);
const MAX_PAGES_PER_CONTEXT = parseInt(process.env.MAX_PAGES_PER_CONTEXT || '20', 10);
const DEFAULT_TIMEOUT = parseInt(process.env.DEFAULT_TIMEOUT || '30000', 10);
const NAVIGATION_TIMEOUT = parseInt(process.env.NAVIGATION_TIMEOUT || '60000', 10);
const SCREENSHOTS_DIR = process.env.SCREENSHOTS_DIR || '/data/screenshots';
const VIDEOS_DIR = process.env.VIDEOS_DIR || '/data/videos';
const DOWNLOADS_DIR = process.env.DOWNLOADS_DIR || '/data/downloads';

// Domain filtering
const ALLOWED_DOMAINS = (process.env.ALLOWED_DOMAINS || '').split(',').filter(Boolean);
const BLOCKED_DOMAINS = (process.env.BLOCKED_DOMAINS || '').split(',').filter(Boolean);

// ============================================================================
// Types
// ============================================================================

interface Session {
  id: string;
  agentId: string;
  browser: Browser;
  context: BrowserContext;
  pages: Map<string, Page>;
  createdAt: Date;
  lastActivityAt: Date;
}

interface PageInfo {
  id: string;
  url: string;
  title: string;
}

// ============================================================================
// Session Manager
// ============================================================================

class BrowserSessionManager {
  private sessions: Map<string, Session> = new Map();
  private browser: Browser | null = null;

  async initialize(): Promise<void> {
    console.log('[Browser] Launching Chromium...');
    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });
    console.log('[Browser] Chromium ready');
  }

  async createSession(agentId: string): Promise<Session> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    if (this.sessions.size >= MAX_CONTEXTS) {
      throw new Error(`Maximum sessions (${MAX_CONTEXTS}) reached`);
    }

    const sessionId = uuidv4();

    // Create browser context with isolation
    const context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      locale: 'en-US',
      timezoneId: 'America/New_York',
      permissions: [],
      geolocation: undefined,
      offline: false,
      // Record videos if enabled
      recordVideo: process.env.RECORD_VIDEO === 'true' ? {
        dir: VIDEOS_DIR,
        size: { width: 1280, height: 720 },
      } : undefined,
    });

    // Set default timeouts
    context.setDefaultTimeout(DEFAULT_TIMEOUT);
    context.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT);

    // Domain filtering
    if (BLOCKED_DOMAINS.length > 0 || ALLOWED_DOMAINS.length > 0) {
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        const domain = url.hostname;

        if (BLOCKED_DOMAINS.some((d) => domain.includes(d))) {
          console.log(`[Browser] Blocked: ${url.href}`);
          await route.abort('blockedbyclient');
          return;
        }

        if (ALLOWED_DOMAINS.length > 0 && !ALLOWED_DOMAINS.some((d) => domain.includes(d))) {
          console.log(`[Browser] Not in allowlist: ${url.href}`);
          await route.abort('blockedbyclient');
          return;
        }

        await route.continue();
      });
    }

    const session: Session = {
      id: sessionId,
      agentId,
      browser: this.browser,
      context,
      pages: new Map(),
      createdAt: new Date(),
      lastActivityAt: new Date(),
    };

    this.sessions.set(sessionId, session);
    console.log(`[Browser] Session created: ${sessionId} for agent ${agentId}`);

    return session;
  }

  getSession(sessionId: string): Session | undefined {
    return this.sessions.get(sessionId);
  }

  async destroySession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Close all pages
    for (const page of session.pages.values()) {
      await page.close().catch(() => {});
    }

    // Close context
    await session.context.close().catch(() => {});

    this.sessions.delete(sessionId);
    console.log(`[Browser] Session destroyed: ${sessionId}`);
  }

  async createPage(sessionId: string): Promise<{ id: string; page: Page }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (session.pages.size >= MAX_PAGES_PER_CONTEXT) {
      throw new Error(`Maximum pages (${MAX_PAGES_PER_CONTEXT}) reached`);
    }

    const pageId = uuidv4();
    const page = await session.context.newPage();

    session.pages.set(pageId, page);
    session.lastActivityAt = new Date();

    return { id: pageId, page };
  }

  async closePage(sessionId: string, pageId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const page = session.pages.get(pageId);
    if (page) {
      await page.close().catch(() => {});
      session.pages.delete(pageId);
    }
  }

  getStats(): {
    sessions: number;
    maxSessions: number;
    browserConnected: boolean;
  } {
    return {
      sessions: this.sessions.size,
      maxSessions: MAX_CONTEXTS,
      browserConnected: this.browser?.isConnected() || false,
    };
  }

  async shutdown(): Promise<void> {
    console.log('[Browser] Shutting down...');

    // Close all sessions
    for (const sessionId of this.sessions.keys()) {
      await this.destroySession(sessionId);
    }

    // Close browser
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }

    console.log('[Browser] Shutdown complete');
  }
}

// ============================================================================
// Express App
// ============================================================================

const app = express();
app.use(express.json());

const sessionManager = new BrowserSessionManager();

// Health check
app.get('/health', (req, res) => {
  const stats = sessionManager.getStats();
  res.json({
    status: stats.browserConnected ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    ...stats,
  });
});

// Create session
app.post('/sessions', async (req, res) => {
  try {
    const { agentId } = req.body;
    if (!agentId) {
      return res.status(400).json({ error: 'agentId required' });
    }

    const session = await sessionManager.createSession(agentId);
    const { page } = await sessionManager.createPage(session.id);

    res.status(201).json({
      sessionId: session.id,
      agentId: session.agentId,
      createdAt: session.createdAt.toISOString(),
    });
  } catch (error) {
    console.error('[Browser] Create session error:', error);
    res.status(500).json({ error: (error as Error).message });
  }
});

// Get session
app.get('/sessions/:sessionId', (req, res) => {
  const session = sessionManager.getSession(req.params.sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const pages: PageInfo[] = [];
  for (const [id, page] of session.pages) {
    pages.push({
      id,
      url: page.url(),
      title: '',
    });
  }

  res.json({
    id: session.id,
    agentId: session.agentId,
    pages,
    createdAt: session.createdAt.toISOString(),
    lastActivityAt: session.lastActivityAt.toISOString(),
  });
});

// Delete session
app.delete('/sessions/:sessionId', async (req, res) => {
  try {
    await sessionManager.destroySession(req.params.sessionId);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Navigate
app.post('/sessions/:sessionId/navigate', async (req, res) => {
  try {
    const session = sessionManager.getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const { url, waitUntil = 'load' } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'url required' });
    }

    // Get first page or create one
    let page: Page;
    if (session.pages.size === 0) {
      const result = await sessionManager.createPage(session.id);
      page = result.page;
    } else {
      page = session.pages.values().next().value!;
    }

    const response = await page.goto(url, {
      waitUntil: waitUntil as 'load' | 'domcontentloaded' | 'networkidle',
    });

    session.lastActivityAt = new Date();

    res.json({
      success: true,
      url: page.url(),
      status: response?.status() || 0,
      title: await page.title(),
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Screenshot
app.post('/sessions/:sessionId/screenshot', async (req, res) => {
  try {
    const session = sessionManager.getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.pages.size === 0) {
      return res.status(400).json({ error: 'No pages in session' });
    }

    const page = session.pages.values().next().value!;
    const { fullPage = false, type = 'png' } = req.body;

    const screenshot = await page.screenshot({
      fullPage,
      type: type as 'png' | 'jpeg',
    });

    session.lastActivityAt = new Date();

    res.json({
      success: true,
      data: screenshot.toString('base64'),
      type,
      url: page.url(),
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Click
app.post('/sessions/:sessionId/click', async (req, res) => {
  try {
    const session = sessionManager.getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.pages.size === 0) {
      return res.status(400).json({ error: 'No pages in session' });
    }

    const page = session.pages.values().next().value!;
    const { selector, x, y } = req.body;

    if (selector) {
      await page.click(selector);
    } else if (x !== undefined && y !== undefined) {
      await page.mouse.click(x, y);
    } else {
      return res.status(400).json({ error: 'selector or x,y coordinates required' });
    }

    session.lastActivityAt = new Date();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Type
app.post('/sessions/:sessionId/type', async (req, res) => {
  try {
    const session = sessionManager.getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.pages.size === 0) {
      return res.status(400).json({ error: 'No pages in session' });
    }

    const page = session.pages.values().next().value!;
    const { selector, text, clear = false } = req.body;

    if (!selector || text === undefined) {
      return res.status(400).json({ error: 'selector and text required' });
    }

    if (clear) {
      await page.fill(selector, text);
    } else {
      await page.type(selector, text);
    }

    session.lastActivityAt = new Date();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Extract content
app.post('/sessions/:sessionId/extract', async (req, res) => {
  try {
    const session = sessionManager.getSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.pages.size === 0) {
      return res.status(400).json({ error: 'No pages in session' });
    }

    const page = session.pages.values().next().value!;
    const { type = 'text', selector } = req.body;

    let content: string;

    if (type === 'html') {
      content = selector
        ? await page.locator(selector).innerHTML()
        : await page.content();
    } else {
      content = selector
        ? await page.locator(selector).innerText()
        : await page.innerText('body');
    }

    session.lastActivityAt = new Date();

    res.json({
      success: true,
      content,
      url: page.url(),
      title: await page.title(),
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// ============================================================================
// Start Server
// ============================================================================

const server = createServer(app);

// WebSocket for live updates
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  console.log('[WebSocket] Client connected');

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message.toString());
      // Handle WebSocket commands
      console.log('[WebSocket] Received:', data);
    } catch (error) {
      console.error('[WebSocket] Error:', error);
    }
  });

  ws.on('close', () => {
    console.log('[WebSocket] Client disconnected');
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[Browser] SIGTERM received');
  await sessionManager.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[Browser] SIGINT received');
  await sessionManager.shutdown();
  process.exit(0);
});

// Start
async function main() {
  await sessionManager.initialize();

  server.listen(PORT, () => {
    console.log(`[Browser] Service running on port ${PORT}`);
  });
}

main().catch((error) => {
  console.error('[Browser] Fatal error:', error);
  process.exit(1);
});
