/**
 * Browser Tools Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createBrowserNavigateTool,
  createBrowserScreenshotTool,
  createBrowserClickTool,
  createBrowserTypeTool,
  createBrowserExtractTextTool,
  createBrowserExtractLinksTool,
  createBrowserExtractFormsTool,
  createBrowserWaitTool,
  createBrowserScrollTool,
  createBrowserSelectTool,
  createBrowserHoverTool,
  createBrowserElementExistsTool,
  createBrowserGetTextTool,
  createBrowserBackTool,
  createBrowserForwardTool,
  createBrowserReloadTool,
  registerBrowserTools,
  getBrowserTools,
  type BrowserToolContext,
  type BrowserSession,
  type BrowserSessionManager,
} from '../../src/tools/browser';
import { ToolRegistry } from '../../src/tools/registry';

// ============================================================================
// Mock Browser Session
// ============================================================================

function createMockSession(id = 'session-1'): BrowserSession {
  let currentUrl = 'about:blank';
  const history: string[] = [];
  let historyIndex = -1;

  return {
    id,
    navigate: vi.fn().mockImplementation(async (url: string) => {
      if (historyIndex < history.length - 1) {
        history.splice(historyIndex + 1);
      }
      history.push(url);
      historyIndex++;
      currentUrl = url;
      return { success: true, url, statusCode: 200, loadTime: 150 };
    }),
    screenshot: vi.fn().mockResolvedValue({
      data: 'base64-screenshot-data',
      format: 'png',
      width: 1280,
      height: 720,
    }),
    click: vi.fn().mockResolvedValue({ success: true }),
    fill: vi.fn().mockResolvedValue({ success: true }),
    type: vi.fn().mockResolvedValue({ success: true }),
    extractText: vi.fn().mockResolvedValue('Page content text here'),
    extractLinks: vi.fn().mockResolvedValue([
      { text: 'Home', href: '/', isInternal: true },
      { text: 'Google', href: 'https://google.com', isInternal: false },
    ]),
    extractForms: vi.fn().mockResolvedValue([
      {
        action: '/search',
        method: 'GET',
        fields: [
          { name: 'q', type: 'text', required: true },
          { name: 'submit', type: 'submit', required: false },
        ],
      },
    ]),
    getCurrentUrl: vi.fn().mockImplementation(() => currentUrl),
    goBack: vi.fn().mockImplementation(async () => {
      if (historyIndex > 0) {
        historyIndex--;
        currentUrl = history[historyIndex];
        return { success: true };
      }
      return { success: false, message: 'No history' };
    }),
    goForward: vi.fn().mockImplementation(async () => {
      if (historyIndex < history.length - 1) {
        historyIndex++;
        currentUrl = history[historyIndex];
        return { success: true };
      }
      return { success: false, message: 'No forward history' };
    }),
    reload: vi.fn().mockResolvedValue({ success: true }),
    select: vi.fn().mockResolvedValue({ success: true }),
    hover: vi.fn().mockResolvedValue({ success: true }),
    waitForSelector: vi.fn().mockResolvedValue({ success: true }),
    elementExists: vi.fn().mockResolvedValue(true),
    getElementText: vi.fn().mockResolvedValue('Element text'),
    scroll: vi.fn().mockResolvedValue({ success: true }),
  };
}

function createMockManager(session?: BrowserSession): BrowserSessionManager {
  const mockSession = session || createMockSession();
  const sessions = new Map<string, BrowserSession>();
  sessions.set(mockSession.id, mockSession);

  return {
    createSession: vi.fn().mockResolvedValue(mockSession),
    getSession: vi.fn().mockImplementation((id: string) => sessions.get(id)),
    destroySession: vi.fn().mockResolvedValue(undefined),
    listSessions: vi.fn().mockReturnValue([
      { id: mockSession.id, agentId: 'agent-1', state: 'active' },
    ]),
  };
}

// ============================================================================
// Test Suites
// ============================================================================

describe('Browser Tools', () => {
  let mockSession: BrowserSession;
  let mockManager: BrowserSessionManager;
  let getContext: () => BrowserToolContext;

  beforeEach(() => {
    mockSession = createMockSession();
    mockManager = createMockManager(mockSession);
    getContext = () => ({
      agentId: 'agent-1',
      browserManager: mockManager,
      sessionId: mockSession.id,
    });
  });

  describe('browser_navigate', () => {
    it('navigates to a URL', async () => {
      const tool = createBrowserNavigateTool(getContext);
      const result = await tool.execute({ url: 'https://example.com' });

      expect(result).toMatchObject({
        success: true,
        url: 'https://example.com',
        statusCode: 200,
      });
      expect(mockSession.navigate).toHaveBeenCalledWith('https://example.com', {
        waitUntil: undefined,
      });
    });

    it('includes screenshot after navigation', async () => {
      const tool = createBrowserNavigateTool(getContext);
      const result = (await tool.execute({
        url: 'https://example.com',
      })) as { screenshot: string };

      expect(result.screenshot).toBe('base64-screenshot-data');
      expect(mockSession.screenshot).toHaveBeenCalled();
    });

    it('respects waitUntil option', async () => {
      const tool = createBrowserNavigateTool(getContext);
      await tool.execute({
        url: 'https://example.com',
        waitUntil: 'networkidle',
      });

      expect(mockSession.navigate).toHaveBeenCalledWith('https://example.com', {
        waitUntil: 'networkidle',
      });
    });

    it('handles navigation failure', async () => {
      (mockSession.navigate as ReturnType<typeof vi.fn>).mockResolvedValue({
        success: false,
        statusCode: 404,
      });

      const tool = createBrowserNavigateTool(getContext);
      const result = await tool.execute({ url: 'https://example.com/404' });

      expect(result).toMatchObject({
        success: false,
        statusCode: 404,
      });
    });
  });

  describe('browser_screenshot', () => {
    it('takes a screenshot', async () => {
      const tool = createBrowserScreenshotTool(getContext);
      const result = (await tool.execute({})) as {
        screenshot: string;
        dimensions: { width: number; height: number };
      };

      expect(result.success).toBe(true);
      expect(result.screenshot).toBe('base64-screenshot-data');
      expect(result.dimensions).toEqual({ width: 1280, height: 720 });
    });

    it('supports fullPage option', async () => {
      const tool = createBrowserScreenshotTool(getContext);
      await tool.execute({ fullPage: true });

      expect(mockSession.screenshot).toHaveBeenCalledWith({ fullPage: true });
    });
  });

  describe('browser_click', () => {
    it('clicks an element', async () => {
      const tool = createBrowserClickTool(getContext);
      const result = await tool.execute({ selector: 'button.submit' });

      expect(result).toMatchObject({
        success: true,
        selector: 'button.submit',
      });
      expect(mockSession.click).toHaveBeenCalledWith('button.submit', {
        button: undefined,
      });
    });

    it('handles different mouse buttons', async () => {
      const tool = createBrowserClickTool(getContext);
      await tool.execute({ selector: 'a.link', button: 'right' });

      expect(mockSession.click).toHaveBeenCalledWith('a.link', {
        button: 'right',
      });
    });

    it('returns error if element not found', async () => {
      (mockSession.elementExists as ReturnType<typeof vi.fn>).mockResolvedValue(
        false
      );

      const tool = createBrowserClickTool(getContext);
      const result = await tool.execute({ selector: 'button.missing' });

      expect(result).toMatchObject({
        success: false,
        error: 'Element not found: button.missing',
      });
    });

    it('includes screenshot after click', async () => {
      const tool = createBrowserClickTool(getContext);
      const result = (await tool.execute({
        selector: 'button',
      })) as { screenshot: string };

      expect(result.screenshot).toBe('base64-screenshot-data');
    });
  });

  describe('browser_type', () => {
    it('types text into an input', async () => {
      const tool = createBrowserTypeTool(getContext);
      const result = await tool.execute({
        selector: 'input[name="search"]',
        text: 'hello world',
      });

      expect(result).toMatchObject({
        success: true,
        selector: 'input[name="search"]',
        text: 'hello world',
      });
      expect(mockSession.type).toHaveBeenCalledWith(
        'input[name="search"]',
        'hello world',
        { delay: undefined }
      );
    });

    it('clears existing text when clear option is true', async () => {
      const tool = createBrowserTypeTool(getContext);
      await tool.execute({
        selector: 'input',
        text: 'new text',
        clear: true,
      });

      expect(mockSession.fill).toHaveBeenCalledWith('input', 'new text');
      expect(mockSession.type).not.toHaveBeenCalled();
    });

    it('supports delay option', async () => {
      const tool = createBrowserTypeTool(getContext);
      await tool.execute({
        selector: 'input',
        text: 'slow typing',
        delay: 100,
      });

      expect(mockSession.type).toHaveBeenCalledWith('input', 'slow typing', {
        delay: 100,
      });
    });

    it('returns error if element not found', async () => {
      (mockSession.elementExists as ReturnType<typeof vi.fn>).mockResolvedValue(
        false
      );

      const tool = createBrowserTypeTool(getContext);
      const result = await tool.execute({
        selector: 'input.missing',
        text: 'test',
      });

      expect(result).toMatchObject({
        success: false,
        error: 'Element not found: input.missing',
      });
    });
  });

  describe('browser_extract_text', () => {
    it('extracts text from page', async () => {
      const tool = createBrowserExtractTextTool(getContext);
      const result = (await tool.execute({})) as { text: string };

      expect(result.success).toBe(true);
      expect(result.text).toBe('Page content text here');
    });

    it('extracts text from specific selector', async () => {
      const tool = createBrowserExtractTextTool(getContext);
      await tool.execute({ selector: '.content' });

      expect(mockSession.getElementText).toHaveBeenCalledWith('.content');
    });

    it('supports maxLength option', async () => {
      const tool = createBrowserExtractTextTool(getContext);
      await tool.execute({ maxLength: 100 });

      expect(mockSession.extractText).toHaveBeenCalledWith({ maxLength: 100 });
    });
  });

  describe('browser_extract_links', () => {
    it('extracts all links from page', async () => {
      const tool = createBrowserExtractLinksTool(getContext);
      const result = (await tool.execute({})) as {
        links: Array<{ text: string; href: string; isInternal: boolean }>;
        count: number;
      };

      expect(result.success).toBe(true);
      expect(result.links).toHaveLength(2);
      expect(result.count).toBe(2);
    });

    it('filters external links when specified', async () => {
      const tool = createBrowserExtractLinksTool(getContext);
      const result = (await tool.execute({ includeExternal: false })) as {
        links: Array<{ isInternal: boolean }>;
      };

      expect(result.links.every((l) => l.isInternal)).toBe(true);
    });
  });

  describe('browser_extract_forms', () => {
    it('extracts forms from page', async () => {
      const tool = createBrowserExtractFormsTool(getContext);
      const result = (await tool.execute({})) as {
        forms: Array<{ action: string; method: string }>;
        count: number;
      };

      expect(result.success).toBe(true);
      expect(result.forms).toHaveLength(1);
      expect(result.forms[0].action).toBe('/search');
    });
  });

  describe('browser_wait', () => {
    it('waits for selector', async () => {
      const tool = createBrowserWaitTool(getContext);
      const result = await tool.execute({ selector: '.loaded' });

      expect(result.success).toBe(true);
      expect(mockSession.waitForSelector).toHaveBeenCalledWith('.loaded', {
        state: undefined,
        timeout: undefined,
      });
    });

    it('supports state option', async () => {
      const tool = createBrowserWaitTool(getContext);
      await tool.execute({ selector: '.modal', state: 'hidden' });

      expect(mockSession.waitForSelector).toHaveBeenCalledWith('.modal', {
        state: 'hidden',
        timeout: undefined,
      });
    });
  });

  describe('browser_scroll', () => {
    it('scrolls the page', async () => {
      const tool = createBrowserScrollTool(getContext);
      const result = await tool.execute({ direction: 'down' });

      expect(result.success).toBe(true);
      expect(mockSession.scroll).toHaveBeenCalledWith('down', undefined);
    });

    it('supports scroll amount', async () => {
      const tool = createBrowserScrollTool(getContext);
      await tool.execute({ direction: 'down', amount: 500 });

      expect(mockSession.scroll).toHaveBeenCalledWith('down', 500);
    });

    it('includes screenshot after scroll', async () => {
      const tool = createBrowserScrollTool(getContext);
      const result = (await tool.execute({
        direction: 'down',
      })) as { screenshot: string };

      expect(result.screenshot).toBe('base64-screenshot-data');
    });
  });

  describe('browser_select', () => {
    it('selects an option', async () => {
      const tool = createBrowserSelectTool(getContext);
      const result = await tool.execute({
        selector: 'select[name="country"]',
        value: 'US',
      });

      expect(result.success).toBe(true);
      expect(mockSession.select).toHaveBeenCalledWith(
        'select[name="country"]',
        'US'
      );
    });

    it('returns error if select not found', async () => {
      (mockSession.elementExists as ReturnType<typeof vi.fn>).mockResolvedValue(
        false
      );

      const tool = createBrowserSelectTool(getContext);
      const result = await tool.execute({
        selector: 'select.missing',
        value: 'test',
      });

      expect(result).toMatchObject({
        success: false,
        error: 'Select element not found: select.missing',
      });
    });
  });

  describe('browser_hover', () => {
    it('hovers over an element', async () => {
      const tool = createBrowserHoverTool(getContext);
      const result = await tool.execute({ selector: '.menu-item' });

      expect(result.success).toBe(true);
      expect(mockSession.hover).toHaveBeenCalledWith('.menu-item');
    });

    it('includes screenshot after hover', async () => {
      const tool = createBrowserHoverTool(getContext);
      const result = (await tool.execute({
        selector: '.dropdown',
      })) as { screenshot: string };

      expect(result.screenshot).toBe('base64-screenshot-data');
    });
  });

  describe('browser_element_exists', () => {
    it('checks if element exists', async () => {
      const tool = createBrowserElementExistsTool(getContext);
      const result = await tool.execute({ selector: '.button' });

      expect(result).toMatchObject({
        exists: true,
        selector: '.button',
      });
    });

    it('returns false for non-existent element', async () => {
      (mockSession.elementExists as ReturnType<typeof vi.fn>).mockResolvedValue(
        false
      );

      const tool = createBrowserElementExistsTool(getContext);
      const result = await tool.execute({ selector: '.missing' });

      expect(result.exists).toBe(false);
    });
  });

  describe('browser_get_element_text', () => {
    it('gets element text', async () => {
      const tool = createBrowserGetTextTool(getContext);
      const result = await tool.execute({ selector: '.title' });

      expect(result).toMatchObject({
        success: true,
        selector: '.title',
        text: 'Element text',
      });
    });

    it('handles null text', async () => {
      (
        mockSession.getElementText as ReturnType<typeof vi.fn>
      ).mockResolvedValue(null);

      const tool = createBrowserGetTextTool(getContext);
      const result = await tool.execute({ selector: '.empty' });

      expect(result).toMatchObject({
        success: false,
        text: '',
      });
    });
  });

  describe('browser_back', () => {
    it('goes back in history', async () => {
      const tool = createBrowserBackTool(getContext);

      // Navigate to build history first
      await mockSession.navigate('https://page1.com');
      await mockSession.navigate('https://page2.com');

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(mockSession.goBack).toHaveBeenCalled();
    });
  });

  describe('browser_forward', () => {
    it('goes forward in history', async () => {
      const tool = createBrowserForwardTool(getContext);
      const result = await tool.execute({});

      expect(mockSession.goForward).toHaveBeenCalled();
    });
  });

  describe('browser_reload', () => {
    it('reloads the page', async () => {
      const tool = createBrowserReloadTool(getContext);
      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(mockSession.reload).toHaveBeenCalled();
    });

    it('includes screenshot after reload', async () => {
      const tool = createBrowserReloadTool(getContext);
      const result = (await tool.execute({})) as { screenshot: string };

      expect(result.screenshot).toBe('base64-screenshot-data');
    });
  });
});

describe('Tool Registration', () => {
  let mockSession: BrowserSession;
  let mockManager: BrowserSessionManager;
  let getContext: () => BrowserToolContext;

  beforeEach(() => {
    mockSession = createMockSession();
    mockManager = createMockManager(mockSession);
    getContext = () => ({
      agentId: 'agent-1',
      browserManager: mockManager,
    });
  });

  describe('registerBrowserTools', () => {
    it('registers all browser tools', () => {
      const registry = new ToolRegistry();
      registerBrowserTools(registry, getContext);

      const tools = registry.list();
      expect(tools.length).toBeGreaterThanOrEqual(16);

      const toolNames = tools.map((t) => t.name);
      expect(toolNames).toContain('browser_navigate');
      expect(toolNames).toContain('browser_screenshot');
      expect(toolNames).toContain('browser_click');
      expect(toolNames).toContain('browser_type');
      expect(toolNames).toContain('browser_extract_text');
      expect(toolNames).toContain('browser_extract_links');
      expect(toolNames).toContain('browser_extract_forms');
      expect(toolNames).toContain('browser_wait');
      expect(toolNames).toContain('browser_scroll');
      expect(toolNames).toContain('browser_select');
      expect(toolNames).toContain('browser_hover');
      expect(toolNames).toContain('browser_element_exists');
      expect(toolNames).toContain('browser_get_element_text');
      expect(toolNames).toContain('browser_back');
      expect(toolNames).toContain('browser_forward');
      expect(toolNames).toContain('browser_reload');
    });

    it('tools can be executed through registry', async () => {
      const registry = new ToolRegistry();
      registerBrowserTools(registry, getContext);

      const result = await registry.execute('browser_element_exists', {
        selector: '.test',
      });

      expect(result).toMatchObject({ exists: true, selector: '.test' });
    });
  });

  describe('getBrowserTools', () => {
    it('returns all browser tool definitions', () => {
      const tools = getBrowserTools(getContext);

      expect(tools.length).toBe(16);
      expect(tools.every((t) => t.name.startsWith('browser_'))).toBe(true);
    });

    it('each tool has required properties', () => {
      const tools = getBrowserTools(getContext);

      for (const tool of tools) {
        expect(tool.name).toBeDefined();
        expect(tool.description).toBeDefined();
        expect(tool.parameters).toBeDefined();
        expect(tool.execute).toBeDefined();
        expect(typeof tool.execute).toBe('function');
      }
    });
  });
});

describe('Session Management', () => {
  it('creates session if none exists', async () => {
    const mockSession = createMockSession();
    const mockManager: BrowserSessionManager = {
      createSession: vi.fn().mockResolvedValue(mockSession),
      getSession: vi.fn().mockReturnValue(undefined),
      destroySession: vi.fn(),
      listSessions: vi.fn().mockReturnValue([]),
    };

    const getContext = () => ({
      agentId: 'agent-new',
      browserManager: mockManager,
    });

    const tool = createBrowserScreenshotTool(getContext);
    await tool.execute({});

    expect(mockManager.createSession).toHaveBeenCalledWith('agent-new');
  });

  it('reuses existing session by sessionId', async () => {
    const mockSession = createMockSession('session-existing');
    const mockManager: BrowserSessionManager = {
      createSession: vi.fn(),
      getSession: vi.fn().mockReturnValue(mockSession),
      destroySession: vi.fn(),
      listSessions: vi.fn().mockReturnValue([]),
    };

    const getContext = () => ({
      agentId: 'agent-1',
      browserManager: mockManager,
      sessionId: 'session-existing',
    });

    const tool = createBrowserScreenshotTool(getContext);
    await tool.execute({});

    expect(mockManager.getSession).toHaveBeenCalledWith('session-existing');
    expect(mockManager.createSession).not.toHaveBeenCalled();
  });

  it('finds session by agentId if no sessionId', async () => {
    const mockSession = createMockSession('agent-session');
    const mockManager: BrowserSessionManager = {
      createSession: vi.fn(),
      getSession: vi.fn().mockReturnValue(mockSession),
      destroySession: vi.fn(),
      listSessions: vi.fn().mockReturnValue([
        { id: 'agent-session', agentId: 'agent-1', state: 'active' },
      ]),
    };

    const getContext = () => ({
      agentId: 'agent-1',
      browserManager: mockManager,
    });

    const tool = createBrowserScreenshotTool(getContext);
    await tool.execute({});

    expect(mockManager.listSessions).toHaveBeenCalledWith('agent-1');
    expect(mockManager.getSession).toHaveBeenCalledWith('agent-session');
    expect(mockManager.createSession).not.toHaveBeenCalled();
  });
});
