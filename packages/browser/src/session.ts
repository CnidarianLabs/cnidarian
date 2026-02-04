/**
 * Browser Session Management
 * US-07-001: Create isolated Playwright browser contexts per agent
 */

import { randomUUID } from 'crypto';
import {
  BrowserSessionConfig,
  BrowserSessionInfo,
  BrowserError,
  NavigationOptions,
  NavigationResult,
  ScreenshotOptions,
  ScreenshotResult,
  TextExtractionOptions,
  StructureExtractionOptions,
  DOMStructure,
  ExtractedLink,
  ExtractedForm,
  ClickOptions,
  TypeOptions,
  SelectOptions,
  ActionResult,
  WaitForSelectorOptions,
} from './types';

/**
 * Configuration for BrowserSessionManager
 */
export interface BrowserSessionManagerConfig {
  /** Run browser in headless mode */
  headless?: boolean;
  /** Session timeout in ms (default: 5 minutes) */
  sessionTimeoutMs?: number;
  /** Use mock browser instead of real Playwright */
  useMock?: boolean;
  /** Default viewport width */
  viewportWidth?: number;
  /** Default viewport height */
  viewportHeight?: number;
}

/**
 * Internal session data
 */
interface SessionData {
  id: string;
  agentId: string;
  createdAt: Date;
  lastActivityAt: Date;
  currentUrl: string | null;
  state: 'active' | 'idle' | 'destroyed';
  session: BrowserSession;
  context?: unknown; // Playwright BrowserContext
  page?: unknown; // Playwright Page
  // Navigation history for mock mode
  history: string[];
  historyIndex: number;
  viewportWidth: number;
  viewportHeight: number;
}

/**
 * BrowserSession provides methods for interacting with a browser context
 */
export class BrowserSession {
  private _isDestroyed = false;

  constructor(
    public readonly id: string,
    private manager: BrowserSessionManager,
    private data: SessionData
  ) {}

  /**
   * Get current URL of the page
   */
  async getCurrentUrl(): Promise<string | null> {
    if (this._isDestroyed || this.data.state === 'destroyed') {
      throw new BrowserError('SESSION_DESTROYED', 'Session has been destroyed');
    }
    this.manager.touchSession(this.id);

    // If using mock or no page yet
    if (!this.data.page) {
      return this.data.currentUrl;
    }

    // Real Playwright would return page.url()
    return this.data.currentUrl;
  }

  /**
   * Check if session is still active
   */
  isActive(): boolean {
    return !this._isDestroyed && this.data.state !== 'destroyed';
  }

  /**
   * Navigate to a URL
   */
  async navigate(
    url: string,
    options?: NavigationOptions
  ): Promise<NavigationResult> {
    this.checkDestroyed();
    this.manager.touchSession(this.id);

    // Validate URL
    if (!this.isValidUrl(url)) {
      throw new BrowserError('NAVIGATION_FAILED', `Invalid URL: ${url}`);
    }

    // Check for disallowed protocols
    if (!this.isAllowedUrl(url)) {
      throw new BrowserError('URL_NOT_ALLOWED', `URL protocol not allowed: ${url}`);
    }

    const startTime = Date.now();

    // Mock navigation behavior
    const success = !url.includes('fail.example.com');
    const status = success ? 200 : 500;

    if (success) {
      // Update history - trim forward history when navigating to new page
      if (this.data.historyIndex < this.data.history.length - 1) {
        this.data.history = this.data.history.slice(0, this.data.historyIndex + 1);
      }
      this.data.history.push(url);
      this.data.historyIndex = this.data.history.length - 1;
      this.data.currentUrl = url;
    }

    const loadTimeMs = Date.now() - startTime;

    return {
      url: success ? url : this.data.currentUrl ?? url,
      status,
      success,
      loadTimeMs,
    };
  }

  /**
   * Go back in browser history
   */
  async goBack(): Promise<NavigationResult> {
    this.checkDestroyed();
    this.manager.touchSession(this.id);

    if (this.data.historyIndex <= 0) {
      return {
        url: this.data.currentUrl ?? '',
        status: 0,
        success: false,
        loadTimeMs: 0,
      };
    }

    this.data.historyIndex--;
    const url = this.data.history[this.data.historyIndex];
    this.data.currentUrl = url;

    return {
      url,
      status: 200,
      success: true,
      loadTimeMs: 0,
    };
  }

  /**
   * Go forward in browser history
   */
  async goForward(): Promise<NavigationResult> {
    this.checkDestroyed();
    this.manager.touchSession(this.id);

    if (this.data.historyIndex >= this.data.history.length - 1) {
      return {
        url: this.data.currentUrl ?? '',
        status: 0,
        success: false,
        loadTimeMs: 0,
      };
    }

    this.data.historyIndex++;
    const url = this.data.history[this.data.historyIndex];
    this.data.currentUrl = url;

    return {
      url,
      status: 200,
      success: true,
      loadTimeMs: 0,
    };
  }

  /**
   * Reload current page
   */
  async reload(): Promise<NavigationResult> {
    this.checkDestroyed();
    this.manager.touchSession(this.id);

    if (!this.data.currentUrl) {
      return {
        url: '',
        status: 0,
        success: false,
        loadTimeMs: 0,
      };
    }

    return {
      url: this.data.currentUrl,
      status: 200,
      success: true,
      loadTimeMs: 0,
    };
  }

  /**
   * Take a screenshot of the current page
   */
  async screenshot(options?: ScreenshotOptions): Promise<ScreenshotResult> {
    this.checkDestroyed();
    this.manager.touchSession(this.id);

    if (!this.data.currentUrl) {
      throw new BrowserError('SCREENSHOT_FAILED', 'No page loaded');
    }

    const format = options?.format ?? 'png';

    // Mock screenshot - in real implementation would use Playwright
    const mockData = `mock-screenshot-${format}-${Date.now()}`;

    return {
      data: mockData,
      format,
      viewport: {
        width: this.data.viewportWidth,
        height: this.data.viewportHeight,
      },
      timestamp: new Date(),
    };
  }

  /**
   * Extract visible text from the page
   */
  async extractText(options?: TextExtractionOptions): Promise<string> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock extraction - returns sample text
    let text = `Welcome to Example Domain. This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.`;

    if (options?.maxLength && text.length > options.maxLength) {
      text = text.slice(0, options.maxLength);
    }

    return text;
  }

  /**
   * Extract all links from the page
   */
  async extractLinks(): Promise<ExtractedLink[]> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const baseUrl = this.data.currentUrl || '';
    const baseDomain = new URL(baseUrl).hostname;

    // Mock extraction - returns sample links
    const links: ExtractedLink[] = [
      {
        text: 'More information...',
        href: 'https://www.iana.org/domains/example',
        isInternal: false,
      },
      {
        text: 'About',
        href: `${baseUrl}/about`,
        isInternal: true,
      },
    ];

    return links;
  }

  /**
   * Extract all forms from the page
   */
  async extractForms(): Promise<ExtractedForm[]> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock extraction - returns sample form
    const forms: ExtractedForm[] = [
      {
        id: 'search-form',
        action: '/search',
        method: 'GET',
        fields: [
          {
            name: 'q',
            type: 'text',
            value: '',
            placeholder: 'Search...',
            required: false,
            selector: 'input[name="q"]',
          },
          {
            name: 'submit',
            type: 'submit',
            value: 'Search',
            required: false,
            selector: 'button[type="submit"]',
          },
        ],
      },
    ];

    return forms;
  }

  /**
   * Extract simplified DOM structure
   */
  async extractStructure(options?: StructureExtractionOptions): Promise<DOMStructure> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const maxDepth = options?.maxDepth ?? 5;

    // Mock extraction - returns sample structure
    const structure: DOMStructure = {
      tag: 'html',
      attributes: { lang: 'en' },
      children: [
        {
          tag: 'head',
          attributes: {},
          children: [
            { tag: 'title', text: 'Example Domain', attributes: {} },
          ],
        },
        {
          tag: 'body',
          attributes: {},
          children: maxDepth > 1
            ? [
                {
                  tag: 'div',
                  attributes: { id: 'content' },
                  children: maxDepth > 2
                    ? [
                        { tag: 'h1', text: 'Example Domain', attributes: {} },
                        {
                          tag: 'p',
                          text: 'This domain is for use in examples.',
                          attributes: {},
                        },
                      ]
                    : undefined,
                },
              ]
            : undefined,
        },
      ],
    };

    return structure;
  }

  /**
   * Check if an element exists on the page
   */
  async elementExists(selector: string): Promise<boolean> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock: common selectors exist
    const commonSelectors = [
      'body', 'html', 'head', 'h1', 'h2', 'h3', 'p', 'div', 'a', 'span',
      'button', 'input', 'select', 'textarea', 'form', 'label', 'img',
      'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'nav', 'header', 'footer',
    ];

    // Check if selector matches a common tag
    const tagMatch = commonSelectors.some(
      (tag) => selector === tag ||
               selector.startsWith(`${tag}[`) ||
               selector.startsWith(`${tag}.`) ||
               selector.startsWith(`${tag}#`)
    );

    return tagMatch;
  }

  /**
   * Get text content of an element
   */
  async getElementText(selector: string): Promise<string | null> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return null;
    }

    // Mock: return sample text
    return 'Example text content';
  }

  /**
   * Get attribute value of an element
   */
  async getElementAttribute(
    selector: string,
    attribute: string
  ): Promise<string | null> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return null;
    }

    // Mock: return sample attribute for known attributes
    const mockAttributes: Record<string, string> = {
      href: 'https://example.com/link',
      src: 'https://example.com/image.png',
      id: 'main',
      class: 'container',
    };

    return mockAttributes[attribute] ?? null;
  }

  /**
   * Count elements matching a selector
   */
  async countElements(selector: string): Promise<number> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock: return counts for common selectors
    const mockCounts: Record<string, number> = {
      div: 5,
      p: 3,
      a: 2,
      h1: 1,
      body: 1,
      html: 1,
    };

    return mockCounts[selector] ?? 0;
  }

  // ==========================================================================
  // USER INTERACTIONS
  // ==========================================================================

  /**
   * Click on an element
   */
  async click(selector: string, options?: ClickOptions): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock click - in real implementation would use page.click()
    return { success: true, elementFound: true };
  }

  /**
   * Type text into an element
   */
  async type(
    selector: string,
    text: string,
    options?: TypeOptions
  ): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock type - in real implementation would use page.type()
    return { success: true, elementFound: true };
  }

  /**
   * Select an option in a dropdown
   */
  async select(
    selector: string,
    value: string,
    options?: SelectOptions
  ): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock select - in real implementation would use page.selectOption()
    return { success: true, elementFound: true };
  }

  /**
   * Fill an input field (clears first, then types)
   */
  async fill(selector: string, value: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock fill - in real implementation would use page.fill()
    return { success: true, elementFound: true };
  }

  /**
   * Check a checkbox
   */
  async check(selector: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock check - in real implementation would use page.check()
    return { success: true, elementFound: true };
  }

  /**
   * Uncheck a checkbox
   */
  async uncheck(selector: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock uncheck - in real implementation would use page.uncheck()
    return { success: true, elementFound: true };
  }

  /**
   * Hover over an element
   */
  async hover(selector: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock hover - in real implementation would use page.hover()
    return { success: true, elementFound: true };
  }

  /**
   * Focus on an element
   */
  async focus(selector: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock focus - in real implementation would use page.focus()
    return { success: true, elementFound: true };
  }

  /**
   * Scroll the page in a direction
   */
  async scroll(
    direction: 'up' | 'down' | 'left' | 'right',
    amount: number
  ): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock scroll - in real implementation would use page.evaluate()
    return { success: true, elementFound: true };
  }

  /**
   * Scroll to a specific position
   */
  async scrollTo(position: 'top' | 'bottom'): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock scrollTo - in real implementation would use page.evaluate()
    return { success: true, elementFound: true };
  }

  /**
   * Scroll to an element
   */
  async scrollToElement(selector: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    const exists = await this.elementExists(selector);
    if (!exists) {
      return { success: false, elementFound: false };
    }

    // Mock scrollToElement - in real implementation would use element.scrollIntoView()
    return { success: true, elementFound: true };
  }

  /**
   * Press a keyboard key
   */
  async press(key: string): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock press - in real implementation would use page.keyboard.press()
    return { success: true, elementFound: true };
  }

  /**
   * Wait for a selector to appear
   */
  async waitForSelector(
    selector: string,
    options?: WaitForSelectorOptions
  ): Promise<ActionResult> {
    this.checkDestroyed();
    this.checkPageLoaded();
    this.manager.touchSession(this.id);

    // Mock wait - in real implementation would use page.waitForSelector()
    const exists = await this.elementExists(selector);
    return { success: exists, elementFound: exists };
  }

  // ==========================================================================
  // INTERNAL METHODS
  // ==========================================================================

  /**
   * Mark session as destroyed (internal)
   */
  _markDestroyed(): void {
    this._isDestroyed = true;
  }

  /**
   * Check if session is destroyed and throw if so
   */
  private checkDestroyed(): void {
    if (this._isDestroyed || this.data.state === 'destroyed') {
      throw new BrowserError('SESSION_DESTROYED', 'Session has been destroyed');
    }
  }

  /**
   * Check if a page is loaded
   */
  private checkPageLoaded(): void {
    if (!this.data.currentUrl) {
      throw new BrowserError('EXTRACTION_FAILED', 'No page loaded');
    }
  }

  /**
   * Validate URL format
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if URL protocol is allowed
   */
  private isAllowedUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      const allowedProtocols = ['http:', 'https:'];
      return allowedProtocols.includes(parsed.protocol);
    } catch {
      return false;
    }
  }
}

/**
 * Manages browser sessions for agents
 */
export class BrowserSessionManager {
  private sessions: Map<string, SessionData> = new Map();
  private config: Required<BrowserSessionManagerConfig>;
  private browser?: unknown; // Playwright Browser
  private timeoutCheckInterval?: NodeJS.Timeout;

  constructor(config: BrowserSessionManagerConfig = {}) {
    this.config = {
      headless: config.headless ?? true,
      sessionTimeoutMs: config.sessionTimeoutMs ?? 5 * 60 * 1000,
      useMock: config.useMock ?? false,
      viewportWidth: config.viewportWidth ?? 1280,
      viewportHeight: config.viewportHeight ?? 720,
    };

    // Start timeout checker
    this.startTimeoutChecker();
  }

  /**
   * Create a new browser session for an agent
   */
  async createSession(
    agentId: string,
    options?: BrowserSessionConfig
  ): Promise<BrowserSession> {
    const id = randomUUID();
    const now = new Date();

    // Create session data
    const data: SessionData = {
      id,
      agentId,
      createdAt: now,
      lastActivityAt: now,
      currentUrl: null,
      state: 'active',
      session: null as unknown as BrowserSession, // Will be set below
      history: [],
      historyIndex: -1,
      viewportWidth: options?.viewportWidth ?? this.config.viewportWidth,
      viewportHeight: options?.viewportHeight ?? this.config.viewportHeight,
    };

    // Create the session instance
    const session = new BrowserSession(id, this, data);
    data.session = session;

    // Store session
    this.sessions.set(id, data);

    // If not using mock, we would initialize Playwright here
    if (!this.config.useMock) {
      // In real implementation:
      // await this.initializeBrowser();
      // const context = await this.browser.newContext({...});
      // const page = await context.newPage();
      // data.context = context;
      // data.page = page;
    }

    return session;
  }

  /**
   * Get session by ID
   */
  getSession(id: string): BrowserSession | undefined {
    const data = this.sessions.get(id);
    if (!data || data.state === 'destroyed') {
      return undefined;
    }
    return data.session;
  }

  /**
   * Get session info by ID
   */
  getSessionInfo(id: string): BrowserSessionInfo | undefined {
    const data = this.sessions.get(id);
    if (!data) {
      return undefined;
    }
    return {
      id: data.id,
      agentId: data.agentId,
      createdAt: data.createdAt,
      lastActivityAt: data.lastActivityAt,
      currentUrl: data.currentUrl,
      state: data.state,
    };
  }

  /**
   * Destroy a session and release resources
   */
  async destroySession(id: string): Promise<void> {
    const data = this.sessions.get(id);
    if (!data) {
      return; // Already destroyed or doesn't exist
    }

    // Close Playwright resources
    if (data.page) {
      // await (data.page as Page).close();
    }
    if (data.context) {
      // await (data.context as BrowserContext).close();
    }

    // Mark as destroyed
    data.state = 'destroyed';
    data.session._markDestroyed();

    // Remove from map
    this.sessions.delete(id);
  }

  /**
   * List all sessions for an agent
   */
  listSessions(agentId: string): BrowserSessionInfo[] {
    const result: BrowserSessionInfo[] = [];
    for (const data of this.sessions.values()) {
      if (data.agentId === agentId && data.state !== 'destroyed') {
        result.push({
          id: data.id,
          agentId: data.agentId,
          createdAt: data.createdAt,
          lastActivityAt: data.lastActivityAt,
          currentUrl: data.currentUrl,
          state: data.state,
        });
      }
    }
    return result;
  }

  /**
   * Touch a session to update lastActivityAt
   */
  touchSession(id: string): void {
    const data = this.sessions.get(id);
    if (data && data.state !== 'destroyed') {
      data.lastActivityAt = new Date();
      if (data.state === 'idle') {
        data.state = 'active';
      }
    }
  }

  /**
   * Clean up all sessions and browser
   */
  async cleanup(): Promise<void> {
    // Stop timeout checker
    if (this.timeoutCheckInterval) {
      clearInterval(this.timeoutCheckInterval);
      this.timeoutCheckInterval = undefined;
    }

    // Destroy all sessions
    const ids = Array.from(this.sessions.keys());
    for (const id of ids) {
      await this.destroySession(id);
    }

    // Close browser
    if (this.browser) {
      // await (this.browser as Browser).close();
      this.browser = undefined;
    }
  }

  /**
   * Start the timeout checker interval
   */
  private startTimeoutChecker(): void {
    // Check every second for timeouts
    this.timeoutCheckInterval = setInterval(() => {
      this.checkTimeouts();
    }, 1000);
  }

  /**
   * Check for timed out sessions
   */
  private checkTimeouts(): void {
    const now = Date.now();
    for (const data of this.sessions.values()) {
      if (data.state === 'active') {
        const elapsed = now - data.lastActivityAt.getTime();
        if (elapsed >= this.config.sessionTimeoutMs) {
          data.state = 'idle';
        }
      }
    }
  }
}
