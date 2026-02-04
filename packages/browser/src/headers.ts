/**
 * Header Management
 *
 * Manages HTTP headers, cookies, user agents, and proxy configuration
 * for browser sessions.
 */

// ============================================================================
// Types
// ============================================================================

export interface Cookie {
  name: string;
  value: string;
  domain?: string;
  path?: string;
  expires?: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'Strict' | 'Lax' | 'None';
}

export interface ProxyConfig {
  server: string;
  username?: string;
  password?: string;
  bypass?: string[];
}

export interface AuthConfig {
  type: 'bearer' | 'basic' | 'custom';
  token?: string;
  username?: string;
  password?: string;
  headerName?: string;
  headerValue?: string;
}

export interface HeaderConfig {
  /** Custom User-Agent string */
  userAgent?: string;
  /** Enable User-Agent rotation */
  rotateUserAgent?: boolean;
  /** Cookies to inject */
  cookies?: Cookie[];
  /** Authentication configuration */
  auth?: AuthConfig;
  /** Custom HTTP headers */
  customHeaders?: Record<string, string>;
  /** Proxy configuration */
  proxy?: ProxyConfig;
  /** Extra headers that bypass standard restrictions */
  extraHeaders?: Record<string, string>;
  /** Accept-Language header */
  acceptLanguage?: string;
  /** Referer header */
  referer?: string;
  /** DNT (Do Not Track) header */
  doNotTrack?: boolean;
}

export interface AppliedHeaders {
  userAgent?: string;
  cookies: Cookie[];
  headers: Record<string, string>;
  proxy?: ProxyConfig;
}

// ============================================================================
// User Agent Database
// ============================================================================

/**
 * Common User-Agent strings for rotation
 */
export const USER_AGENTS = {
  // Desktop - Chrome
  chrome_windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  chrome_mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  chrome_linux: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',

  // Desktop - Firefox
  firefox_windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  firefox_mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:121.0) Gecko/20100101 Firefox/121.0',
  firefox_linux: 'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0',

  // Desktop - Safari
  safari_mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',

  // Desktop - Edge
  edge_windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',

  // Mobile - Chrome
  chrome_android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  chrome_iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1',

  // Mobile - Safari
  safari_iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
  safari_ipad: 'Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',

  // Bot/Crawler (for testing)
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  bingbot: 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
};

export type UserAgentKey = keyof typeof USER_AGENTS;

/**
 * User-Agent categories for rotation
 */
export const USER_AGENT_CATEGORIES = {
  desktop: [
    USER_AGENTS.chrome_windows,
    USER_AGENTS.chrome_mac,
    USER_AGENTS.chrome_linux,
    USER_AGENTS.firefox_windows,
    USER_AGENTS.firefox_mac,
    USER_AGENTS.firefox_linux,
    USER_AGENTS.safari_mac,
    USER_AGENTS.edge_windows,
  ],
  mobile: [
    USER_AGENTS.chrome_android,
    USER_AGENTS.chrome_iphone,
    USER_AGENTS.safari_iphone,
    USER_AGENTS.safari_ipad,
  ],
  all: [
    USER_AGENTS.chrome_windows,
    USER_AGENTS.chrome_mac,
    USER_AGENTS.chrome_linux,
    USER_AGENTS.firefox_windows,
    USER_AGENTS.firefox_mac,
    USER_AGENTS.firefox_linux,
    USER_AGENTS.safari_mac,
    USER_AGENTS.edge_windows,
    USER_AGENTS.chrome_android,
    USER_AGENTS.chrome_iphone,
    USER_AGENTS.safari_iphone,
    USER_AGENTS.safari_ipad,
  ],
};

// ============================================================================
// Header Manager
// ============================================================================

export class HeaderManager {
  private config: HeaderConfig;
  private currentUserAgent: string | null = null;
  private usedUserAgents: Set<string> = new Set();

  constructor(config: HeaderConfig = {}) {
    this.config = config;
  }

  /**
   * Get a random User-Agent string
   */
  getRandomUserAgent(category: 'desktop' | 'mobile' | 'all' = 'desktop'): string {
    const agents = USER_AGENT_CATEGORIES[category];
    const index = Math.floor(Math.random() * agents.length);
    return agents[index];
  }

  /**
   * Get a unique User-Agent (not used before in this session)
   */
  getUniqueUserAgent(category: 'desktop' | 'mobile' | 'all' = 'desktop'): string {
    const agents = USER_AGENT_CATEGORIES[category];
    const unused = agents.filter((ua) => !this.usedUserAgents.has(ua));

    if (unused.length === 0) {
      // All used, reset and start over
      this.usedUserAgents.clear();
      return this.getRandomUserAgent(category);
    }

    const index = Math.floor(Math.random() * unused.length);
    const userAgent = unused[index];
    this.usedUserAgents.add(userAgent);
    return userAgent;
  }

  /**
   * Rotate to a new User-Agent
   */
  rotateUserAgent(category: 'desktop' | 'mobile' | 'all' = 'desktop'): string {
    this.currentUserAgent = this.getUniqueUserAgent(category);
    return this.currentUserAgent;
  }

  /**
   * Get the current User-Agent
   */
  getCurrentUserAgent(): string {
    if (!this.currentUserAgent) {
      this.currentUserAgent =
        this.config.userAgent || this.getRandomUserAgent('desktop');
    }
    return this.currentUserAgent;
  }

  /**
   * Build auth header from config
   */
  buildAuthHeader(): Record<string, string> {
    if (!this.config.auth) {
      return {};
    }

    const { type, token, username, password, headerName, headerValue } = this.config.auth;

    switch (type) {
      case 'bearer':
        if (token) {
          return { Authorization: `Bearer ${token}` };
        }
        break;

      case 'basic':
        if (username && password) {
          const credentials = Buffer.from(`${username}:${password}`).toString('base64');
          return { Authorization: `Basic ${credentials}` };
        }
        break;

      case 'custom':
        if (headerName && headerValue) {
          return { [headerName]: headerValue };
        }
        break;
    }

    return {};
  }

  /**
   * Build all headers from config
   */
  buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};

    // User-Agent
    if (this.config.rotateUserAgent) {
      headers['User-Agent'] = this.rotateUserAgent();
    } else if (this.config.userAgent) {
      headers['User-Agent'] = this.config.userAgent;
    }

    // Accept-Language
    if (this.config.acceptLanguage) {
      headers['Accept-Language'] = this.config.acceptLanguage;
    }

    // Referer
    if (this.config.referer) {
      headers['Referer'] = this.config.referer;
    }

    // DNT
    if (this.config.doNotTrack) {
      headers['DNT'] = '1';
    }

    // Auth headers
    Object.assign(headers, this.buildAuthHeader());

    // Custom headers
    if (this.config.customHeaders) {
      Object.assign(headers, this.config.customHeaders);
    }

    // Extra headers (override any previous)
    if (this.config.extraHeaders) {
      Object.assign(headers, this.config.extraHeaders);
    }

    return headers;
  }

  /**
   * Get all applied configuration
   */
  getAppliedConfig(): AppliedHeaders {
    return {
      userAgent: this.getCurrentUserAgent(),
      cookies: this.config.cookies || [],
      headers: this.buildHeaders(),
      proxy: this.config.proxy,
    };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<HeaderConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): HeaderConfig {
    return { ...this.config };
  }

  /**
   * Set User-Agent directly
   */
  setUserAgent(userAgent: string): void {
    this.config.userAgent = userAgent;
    this.currentUserAgent = userAgent;
  }

  /**
   * Add a cookie
   */
  addCookie(cookie: Cookie): void {
    if (!this.config.cookies) {
      this.config.cookies = [];
    }
    // Remove existing cookie with same name and domain
    this.config.cookies = this.config.cookies.filter(
      (c) => !(c.name === cookie.name && c.domain === cookie.domain)
    );
    this.config.cookies.push(cookie);
  }

  /**
   * Remove a cookie
   */
  removeCookie(name: string, domain?: string): void {
    if (!this.config.cookies) return;
    this.config.cookies = this.config.cookies.filter(
      (c) => !(c.name === name && (!domain || c.domain === domain))
    );
  }

  /**
   * Clear all cookies
   */
  clearCookies(): void {
    this.config.cookies = [];
  }

  /**
   * Set authentication
   */
  setAuth(auth: AuthConfig): void {
    this.config.auth = auth;
  }

  /**
   * Clear authentication
   */
  clearAuth(): void {
    this.config.auth = undefined;
  }

  /**
   * Set a custom header
   */
  setHeader(name: string, value: string): void {
    if (!this.config.customHeaders) {
      this.config.customHeaders = {};
    }
    this.config.customHeaders[name] = value;
  }

  /**
   * Remove a custom header
   */
  removeHeader(name: string): void {
    if (this.config.customHeaders) {
      delete this.config.customHeaders[name];
    }
  }

  /**
   * Set proxy configuration
   */
  setProxy(proxy: ProxyConfig): void {
    this.config.proxy = proxy;
  }

  /**
   * Clear proxy configuration
   */
  clearProxy(): void {
    this.config.proxy = undefined;
  }

  /**
   * Check if proxy is configured
   */
  hasProxy(): boolean {
    return Boolean(this.config.proxy);
  }

  /**
   * Clone this header manager with current state
   */
  clone(): HeaderManager {
    const cloned = new HeaderManager({ ...this.config });
    cloned.currentUserAgent = this.currentUserAgent;
    cloned.usedUserAgents = new Set(this.usedUserAgents);
    return cloned;
  }

  /**
   * Reset state (clear rotation history, etc.)
   */
  reset(): void {
    this.currentUserAgent = null;
    this.usedUserAgents.clear();
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Create a header manager with common presets
 */
export function createHeaderManager(
  preset?: 'stealth' | 'mobile' | 'api' | 'minimal'
): HeaderManager {
  switch (preset) {
    case 'stealth':
      return new HeaderManager({
        rotateUserAgent: true,
        acceptLanguage: 'en-US,en;q=0.9',
        doNotTrack: false,
        customHeaders: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Encoding': 'gzip, deflate, br',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
        },
      });

    case 'mobile':
      return new HeaderManager({
        userAgent: USER_AGENTS.chrome_android,
        acceptLanguage: 'en-US,en;q=0.9',
        customHeaders: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        },
      });

    case 'api':
      return new HeaderManager({
        customHeaders: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

    case 'minimal':
    default:
      return new HeaderManager({});
  }
}

/**
 * Create auth config for Bearer token
 */
export function bearerAuth(token: string): AuthConfig {
  return { type: 'bearer', token };
}

/**
 * Create auth config for Basic auth
 */
export function basicAuth(username: string, password: string): AuthConfig {
  return { type: 'basic', username, password };
}

/**
 * Create auth config for custom header
 */
export function customAuth(headerName: string, headerValue: string): AuthConfig {
  return { type: 'custom', headerName, headerValue };
}

/**
 * Create a simple cookie
 */
export function createCookie(
  name: string,
  value: string,
  options: Partial<Omit<Cookie, 'name' | 'value'>> = {}
): Cookie {
  return { name, value, ...options };
}

/**
 * Create a proxy config
 */
export function createProxy(
  server: string,
  options: Partial<Omit<ProxyConfig, 'server'>> = {}
): ProxyConfig {
  return { server, ...options };
}
