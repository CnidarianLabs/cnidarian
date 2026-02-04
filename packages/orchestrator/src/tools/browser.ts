/**
 * Browser Tools
 *
 * Tools for browser automation integrated with the orchestrator.
 * These tools allow agents to navigate websites, take screenshots,
 * extract content, and interact with page elements.
 */

import { z } from 'zod';
import type { ToolDefinition } from './registry';

// ============================================================================
// Types
// ============================================================================

/**
 * Browser session manager interface
 * This matches the @cnidarian/browser package API
 */
export interface BrowserSession {
  id: string;
  navigate(url: string, options?: NavigateOptions): Promise<NavigationResult>;
  screenshot(options?: ScreenshotOptions): Promise<ScreenshotResult>;
  click(selector: string, options?: ClickOptions): Promise<ActionResult>;
  fill(selector: string, value: string): Promise<ActionResult>;
  type(selector: string, text: string, options?: TypeOptions): Promise<ActionResult>;
  extractText(options?: ExtractOptions): Promise<string>;
  extractLinks(): Promise<ExtractedLink[]>;
  extractForms(): Promise<ExtractedForm[]>;
  getCurrentUrl(): string;
  goBack(): Promise<ActionResult>;
  goForward(): Promise<ActionResult>;
  reload(): Promise<ActionResult>;
  select(selector: string, value: string): Promise<ActionResult>;
  hover(selector: string): Promise<ActionResult>;
  waitForSelector(selector: string, options?: WaitOptions): Promise<ActionResult>;
  elementExists(selector: string): Promise<boolean>;
  getElementText(selector: string): Promise<string | null>;
  scroll(direction: 'up' | 'down' | 'left' | 'right', amount?: number): Promise<ActionResult>;
}

export interface BrowserSessionManager {
  createSession(agentId: string, options?: SessionOptions): Promise<BrowserSession>;
  getSession(sessionId: string): BrowserSession | undefined;
  destroySession(sessionId: string): Promise<void>;
  listSessions(agentId: string): SessionInfo[];
}

interface NavigateOptions {
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle';
  timeout?: number;
}

interface NavigationResult {
  success: boolean;
  url: string;
  statusCode?: number;
  loadTime?: number;
}

interface ScreenshotOptions {
  fullPage?: boolean;
  format?: 'png' | 'jpeg';
  quality?: number;
}

interface ScreenshotResult {
  data: string; // base64
  format: string;
  width: number;
  height: number;
}

interface ClickOptions {
  button?: 'left' | 'right' | 'middle';
  clickCount?: number;
}

interface TypeOptions {
  delay?: number;
}

interface ExtractOptions {
  maxLength?: number;
  selector?: string;
}

interface WaitOptions {
  state?: 'attached' | 'detached' | 'visible' | 'hidden';
  timeout?: number;
}

interface SessionOptions {
  headless?: boolean;
  viewport?: { width: number; height: number };
  userAgent?: string;
}

interface SessionInfo {
  id: string;
  agentId: string;
  state: string;
  currentUrl?: string;
}

interface ActionResult {
  success: boolean;
  message?: string;
}

interface ExtractedLink {
  text: string;
  href: string;
  isInternal: boolean;
}

interface ExtractedForm {
  action: string;
  method: string;
  fields: Array<{
    name: string;
    type: string;
    required: boolean;
  }>;
}

// ============================================================================
// Browser Context for Tool Execution
// ============================================================================

/**
 * Context provided to browser tools during execution
 */
export interface BrowserToolContext {
  agentId: string;
  browserManager: BrowserSessionManager;
  /** Current session ID, if one is active */
  sessionId?: string;
}

/**
 * Get or create a browser session for the agent
 */
async function getOrCreateSession(
  context: BrowserToolContext
): Promise<BrowserSession> {
  // If we have an active session ID, try to get it
  if (context.sessionId) {
    const existing = context.browserManager.getSession(context.sessionId);
    if (existing) {
      return existing;
    }
  }

  // Check if agent has any sessions
  const sessions = context.browserManager.listSessions(context.agentId);
  if (sessions.length > 0) {
    const session = context.browserManager.getSession(sessions[0].id);
    if (session) {
      return session;
    }
  }

  // Create new session
  return context.browserManager.createSession(context.agentId);
}

// ============================================================================
// Tool Schemas
// ============================================================================

const navigateSchema = z.object({
  url: z.string().url().describe('The URL to navigate to'),
  waitUntil: z
    .enum(['load', 'domcontentloaded', 'networkidle'])
    .optional()
    .describe('When to consider navigation complete'),
});

const screenshotSchema = z.object({
  fullPage: z
    .boolean()
    .optional()
    .describe('Capture the full scrollable page'),
});

const clickSchema = z.object({
  selector: z.string().describe('CSS selector of the element to click'),
  button: z
    .enum(['left', 'right', 'middle'])
    .optional()
    .describe('Mouse button to use'),
});

const typeSchema = z.object({
  selector: z.string().describe('CSS selector of the input element'),
  text: z.string().describe('Text to type into the element'),
  clear: z
    .boolean()
    .optional()
    .describe('Clear existing text before typing'),
  delay: z.number().optional().describe('Delay between keystrokes in ms'),
});

const extractTextSchema = z.object({
  selector: z
    .string()
    .optional()
    .describe('CSS selector to extract from (default: whole page)'),
  maxLength: z
    .number()
    .optional()
    .describe('Maximum characters to return'),
});

const extractLinksSchema = z.object({
  includeExternal: z
    .boolean()
    .optional()
    .default(true)
    .describe('Include external links'),
});

const extractFormsSchema = z.object({});

const waitForSelectorSchema = z.object({
  selector: z.string().describe('CSS selector to wait for'),
  state: z
    .enum(['attached', 'detached', 'visible', 'hidden'])
    .optional()
    .describe('Element state to wait for'),
  timeout: z.number().optional().describe('Timeout in milliseconds'),
});

const scrollSchema = z.object({
  direction: z
    .enum(['up', 'down', 'left', 'right'])
    .describe('Direction to scroll'),
  amount: z.number().optional().describe('Amount to scroll in pixels'),
});

const selectSchema = z.object({
  selector: z.string().describe('CSS selector of the select element'),
  value: z.string().describe('Value to select'),
});

const hoverSchema = z.object({
  selector: z.string().describe('CSS selector of the element to hover'),
});

const elementExistsSchema = z.object({
  selector: z.string().describe('CSS selector to check'),
});

const getElementTextSchema = z.object({
  selector: z.string().describe('CSS selector of the element'),
});

// ============================================================================
// Tool Definitions
// ============================================================================

/**
 * Navigate to a URL
 */
export function createBrowserNavigateTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof navigateSchema> {
  return {
    name: 'browser_navigate',
    description:
      'Navigate the browser to a URL. Returns the page title and a screenshot.',
    parameters: navigateSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const result = await session.navigate(args.url, {
        waitUntil: args.waitUntil,
      });

      if (!result.success) {
        return {
          success: false,
          error: `Failed to navigate to ${args.url}`,
          statusCode: result.statusCode,
        };
      }

      // Take a screenshot after navigation
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: true,
        url: session.getCurrentUrl(),
        statusCode: result.statusCode,
        loadTime: result.loadTime,
        screenshot: screenshot.data,
      };
    },
  };
}

/**
 * Take a screenshot of the current page
 */
export function createBrowserScreenshotTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof screenshotSchema> {
  return {
    name: 'browser_screenshot',
    description: 'Take a screenshot of the current browser page.',
    parameters: screenshotSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const screenshot = await session.screenshot({
        fullPage: args.fullPage,
      });

      return {
        success: true,
        url: session.getCurrentUrl(),
        screenshot: screenshot.data,
        dimensions: {
          width: screenshot.width,
          height: screenshot.height,
        },
      };
    },
  };
}

/**
 * Click an element on the page
 */
export function createBrowserClickTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof clickSchema> {
  return {
    name: 'browser_click',
    description:
      'Click an element on the page using a CSS selector. Returns updated screenshot.',
    parameters: clickSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      // Check if element exists
      const exists = await session.elementExists(args.selector);
      if (!exists) {
        return {
          success: false,
          error: `Element not found: ${args.selector}`,
        };
      }

      const result = await session.click(args.selector, {
        button: args.button,
      });

      if (!result.success) {
        return {
          success: false,
          error: result.message || 'Click failed',
        };
      }

      // Take screenshot after click
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: true,
        selector: args.selector,
        url: session.getCurrentUrl(),
        screenshot: screenshot.data,
      };
    },
  };
}

/**
 * Type text into an input element
 */
export function createBrowserTypeTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof typeSchema> {
  return {
    name: 'browser_type',
    description: 'Type text into an input field or textarea.',
    parameters: typeSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      // Check if element exists
      const exists = await session.elementExists(args.selector);
      if (!exists) {
        return {
          success: false,
          error: `Element not found: ${args.selector}`,
        };
      }

      let result: ActionResult;
      if (args.clear) {
        // Use fill which clears first
        result = await session.fill(args.selector, args.text);
      } else {
        // Use type which appends
        result = await session.type(args.selector, args.text, {
          delay: args.delay,
        });
      }

      if (!result.success) {
        return {
          success: false,
          error: result.message || 'Type failed',
        };
      }

      return {
        success: true,
        selector: args.selector,
        text: args.text,
      };
    },
  };
}

/**
 * Extract text content from the page
 */
export function createBrowserExtractTextTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof extractTextSchema> {
  return {
    name: 'browser_extract_text',
    description:
      'Extract text content from the page or a specific element.',
    parameters: extractTextSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      let text: string;
      if (args.selector) {
        const elementText = await session.getElementText(args.selector);
        text = elementText || '';
      } else {
        text = await session.extractText({ maxLength: args.maxLength });
      }

      return {
        success: true,
        url: session.getCurrentUrl(),
        text,
        length: text.length,
      };
    },
  };
}

/**
 * Extract all links from the page
 */
export function createBrowserExtractLinksTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof extractLinksSchema> {
  return {
    name: 'browser_extract_links',
    description: 'Extract all links from the current page.',
    parameters: extractLinksSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const links = await session.extractLinks();

      // Default to including external links
      const includeExternal = args.includeExternal !== false;
      const filtered = includeExternal
        ? links
        : links.filter((l) => l.isInternal);

      return {
        success: true,
        url: session.getCurrentUrl(),
        links: filtered,
        count: filtered.length,
      };
    },
  };
}

/**
 * Extract forms from the page
 */
export function createBrowserExtractFormsTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof extractFormsSchema> {
  return {
    name: 'browser_extract_forms',
    description: 'Extract all forms and their fields from the current page.',
    parameters: extractFormsSchema,
    execute: async () => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const forms = await session.extractForms();

      return {
        success: true,
        url: session.getCurrentUrl(),
        forms,
        count: forms.length,
      };
    },
  };
}

/**
 * Wait for an element to appear
 */
export function createBrowserWaitTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof waitForSelectorSchema> {
  return {
    name: 'browser_wait',
    description: 'Wait for an element to appear or reach a specific state.',
    parameters: waitForSelectorSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const result = await session.waitForSelector(args.selector, {
        state: args.state,
        timeout: args.timeout,
      });

      return {
        success: result.success,
        selector: args.selector,
        message: result.message,
      };
    },
  };
}

/**
 * Scroll the page
 */
export function createBrowserScrollTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof scrollSchema> {
  return {
    name: 'browser_scroll',
    description: 'Scroll the page in a direction.',
    parameters: scrollSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const result = await session.scroll(args.direction, args.amount);

      // Take screenshot after scroll
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: result.success,
        direction: args.direction,
        screenshot: screenshot.data,
      };
    },
  };
}

/**
 * Select an option from a dropdown
 */
export function createBrowserSelectTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof selectSchema> {
  return {
    name: 'browser_select',
    description: 'Select an option from a dropdown (select element).',
    parameters: selectSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const exists = await session.elementExists(args.selector);
      if (!exists) {
        return {
          success: false,
          error: `Select element not found: ${args.selector}`,
        };
      }

      const result = await session.select(args.selector, args.value);

      return {
        success: result.success,
        selector: args.selector,
        value: args.value,
      };
    },
  };
}

/**
 * Hover over an element
 */
export function createBrowserHoverTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof hoverSchema> {
  return {
    name: 'browser_hover',
    description: 'Hover over an element (useful for dropdown menus).',
    parameters: hoverSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const exists = await session.elementExists(args.selector);
      if (!exists) {
        return {
          success: false,
          error: `Element not found: ${args.selector}`,
        };
      }

      const result = await session.hover(args.selector);

      // Take screenshot to show hover state
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: result.success,
        selector: args.selector,
        screenshot: screenshot.data,
      };
    },
  };
}

/**
 * Check if an element exists
 */
export function createBrowserElementExistsTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof elementExistsSchema> {
  return {
    name: 'browser_element_exists',
    description: 'Check if an element exists on the page.',
    parameters: elementExistsSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const exists = await session.elementExists(args.selector);

      return {
        exists,
        selector: args.selector,
      };
    },
  };
}

/**
 * Get text content of an element
 */
export function createBrowserGetTextTool(
  getContext: () => BrowserToolContext
): ToolDefinition<typeof getElementTextSchema> {
  return {
    name: 'browser_get_element_text',
    description: 'Get the text content of a specific element.',
    parameters: getElementTextSchema,
    execute: async (args) => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const text = await session.getElementText(args.selector);

      return {
        success: text !== null,
        selector: args.selector,
        text: text || '',
      };
    },
  };
}

/**
 * Go back in browser history
 */
export function createBrowserBackTool(
  getContext: () => BrowserToolContext
): ToolDefinition<z.ZodObject<{}>> {
  return {
    name: 'browser_back',
    description: 'Go back to the previous page in browser history.',
    parameters: z.object({}),
    execute: async () => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const result = await session.goBack();
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: result.success,
        url: session.getCurrentUrl(),
        screenshot: screenshot.data,
      };
    },
  };
}

/**
 * Go forward in browser history
 */
export function createBrowserForwardTool(
  getContext: () => BrowserToolContext
): ToolDefinition<z.ZodObject<{}>> {
  return {
    name: 'browser_forward',
    description: 'Go forward in browser history.',
    parameters: z.object({}),
    execute: async () => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const result = await session.goForward();
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: result.success,
        url: session.getCurrentUrl(),
        screenshot: screenshot.data,
      };
    },
  };
}

/**
 * Reload the current page
 */
export function createBrowserReloadTool(
  getContext: () => BrowserToolContext
): ToolDefinition<z.ZodObject<{}>> {
  return {
    name: 'browser_reload',
    description: 'Reload the current page.',
    parameters: z.object({}),
    execute: async () => {
      const context = getContext();
      const session = await getOrCreateSession(context);

      const result = await session.reload();
      const screenshot = await session.screenshot({ fullPage: false });

      return {
        success: result.success,
        url: session.getCurrentUrl(),
        screenshot: screenshot.data,
      };
    },
  };
}

// ============================================================================
// Tool Registration Helper
// ============================================================================

/**
 * Register all browser tools with a tool registry
 */
export function registerBrowserTools(
  registry: { register: (tool: ToolDefinition) => void },
  getContext: () => BrowserToolContext
): void {
  const tools = [
    createBrowserNavigateTool(getContext),
    createBrowserScreenshotTool(getContext),
    createBrowserClickTool(getContext),
    createBrowserTypeTool(getContext),
    createBrowserExtractTextTool(getContext),
    createBrowserExtractLinksTool(getContext),
    createBrowserExtractFormsTool(getContext),
    createBrowserWaitTool(getContext),
    createBrowserScrollTool(getContext),
    createBrowserSelectTool(getContext),
    createBrowserHoverTool(getContext),
    createBrowserElementExistsTool(getContext),
    createBrowserGetTextTool(getContext),
    createBrowserBackTool(getContext),
    createBrowserForwardTool(getContext),
    createBrowserReloadTool(getContext),
  ];

  for (const tool of tools) {
    registry.register(tool);
  }
}

/**
 * Get all browser tool definitions
 */
export function getBrowserTools(
  getContext: () => BrowserToolContext
): ToolDefinition[] {
  return [
    createBrowserNavigateTool(getContext),
    createBrowserScreenshotTool(getContext),
    createBrowserClickTool(getContext),
    createBrowserTypeTool(getContext),
    createBrowserExtractTextTool(getContext),
    createBrowserExtractLinksTool(getContext),
    createBrowserExtractFormsTool(getContext),
    createBrowserWaitTool(getContext),
    createBrowserScrollTool(getContext),
    createBrowserSelectTool(getContext),
    createBrowserHoverTool(getContext),
    createBrowserElementExistsTool(getContext),
    createBrowserGetTextTool(getContext),
    createBrowserBackTool(getContext),
    createBrowserForwardTool(getContext),
    createBrowserReloadTool(getContext),
  ];
}
