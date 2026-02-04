/**
 * Header Management Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  HeaderManager,
  createHeaderManager,
  bearerAuth,
  basicAuth,
  customAuth,
  createCookie,
  createProxy,
  USER_AGENTS,
  USER_AGENT_CATEGORIES,
  type Cookie,
  type ProxyConfig,
  type AuthConfig,
  type HeaderConfig,
} from '../src/headers';

// ============================================================================
// User Agent Tests
// ============================================================================

describe('User Agents', () => {
  describe('USER_AGENTS constant', () => {
    it('contains Chrome user agents', () => {
      expect(USER_AGENTS.chrome_windows).toContain('Chrome');
      expect(USER_AGENTS.chrome_mac).toContain('Chrome');
      expect(USER_AGENTS.chrome_linux).toContain('Chrome');
    });

    it('contains Firefox user agents', () => {
      expect(USER_AGENTS.firefox_windows).toContain('Firefox');
      expect(USER_AGENTS.firefox_mac).toContain('Firefox');
      expect(USER_AGENTS.firefox_linux).toContain('Firefox');
    });

    it('contains Safari user agents', () => {
      expect(USER_AGENTS.safari_mac).toContain('Safari');
      expect(USER_AGENTS.safari_iphone).toContain('Safari');
      expect(USER_AGENTS.safari_ipad).toContain('Safari');
    });

    it('contains Edge user agent', () => {
      expect(USER_AGENTS.edge_windows).toContain('Edg');
    });

    it('contains mobile user agents', () => {
      expect(USER_AGENTS.chrome_android).toContain('Mobile');
      expect(USER_AGENTS.chrome_iphone).toContain('Mobile');
    });

    it('contains bot user agents', () => {
      expect(USER_AGENTS.googlebot).toContain('Googlebot');
      expect(USER_AGENTS.bingbot).toContain('bingbot');
    });
  });

  describe('USER_AGENT_CATEGORIES', () => {
    it('has desktop category with 8 agents', () => {
      expect(USER_AGENT_CATEGORIES.desktop).toHaveLength(8);
    });

    it('has mobile category with 4 agents', () => {
      expect(USER_AGENT_CATEGORIES.mobile).toHaveLength(4);
    });

    it('has all category with 12 agents', () => {
      expect(USER_AGENT_CATEGORIES.all).toHaveLength(12);
    });

    it('all contains all desktop and mobile agents', () => {
      for (const ua of USER_AGENT_CATEGORIES.desktop) {
        expect(USER_AGENT_CATEGORIES.all).toContain(ua);
      }
      for (const ua of USER_AGENT_CATEGORIES.mobile) {
        expect(USER_AGENT_CATEGORIES.all).toContain(ua);
      }
    });
  });
});

// ============================================================================
// HeaderManager Tests
// ============================================================================

describe('HeaderManager', () => {
  let manager: HeaderManager;

  beforeEach(() => {
    manager = new HeaderManager();
  });

  describe('User Agent Management', () => {
    it('returns random user agent', () => {
      const ua = manager.getRandomUserAgent();
      expect(USER_AGENT_CATEGORIES.desktop).toContain(ua);
    });

    it('returns random user agent for mobile category', () => {
      const ua = manager.getRandomUserAgent('mobile');
      expect(USER_AGENT_CATEGORIES.mobile).toContain(ua);
    });

    it('returns random user agent from all categories', () => {
      const ua = manager.getRandomUserAgent('all');
      expect(USER_AGENT_CATEGORIES.all).toContain(ua);
    });

    it('gets unique user agents', () => {
      const agents = new Set<string>();
      for (let i = 0; i < 8; i++) {
        agents.add(manager.getUniqueUserAgent('desktop'));
      }
      // All 8 desktop agents should be unique
      expect(agents.size).toBe(8);
    });

    it('resets when all unique agents used', () => {
      // Use all 8 desktop agents
      for (let i = 0; i < 8; i++) {
        manager.getUniqueUserAgent('desktop');
      }
      // Should still return a valid agent
      const ua = manager.getUniqueUserAgent('desktop');
      expect(USER_AGENT_CATEGORIES.desktop).toContain(ua);
    });

    it('rotates user agent', () => {
      const ua1 = manager.rotateUserAgent();
      const ua2 = manager.rotateUserAgent();

      expect(ua1).not.toBe(ua2);
      expect(USER_AGENT_CATEGORIES.desktop).toContain(ua1);
      expect(USER_AGENT_CATEGORIES.desktop).toContain(ua2);
    });

    it('gets current user agent', () => {
      const ua = manager.getCurrentUserAgent();
      expect(ua).toBeDefined();
      expect(typeof ua).toBe('string');
    });

    it('uses configured user agent', () => {
      const customUA = 'Custom/1.0';
      const configuredManager = new HeaderManager({ userAgent: customUA });

      expect(configuredManager.getCurrentUserAgent()).toBe(customUA);
    });

    it('sets user agent directly', () => {
      const customUA = 'MyBot/2.0';
      manager.setUserAgent(customUA);

      expect(manager.getCurrentUserAgent()).toBe(customUA);
    });
  });

  describe('Cookie Management', () => {
    it('adds a cookie', () => {
      manager.addCookie({ name: 'session', value: 'abc123' });

      const config = manager.getConfig();
      expect(config.cookies).toHaveLength(1);
      expect(config.cookies![0].name).toBe('session');
    });

    it('replaces cookie with same name and domain', () => {
      manager.addCookie({ name: 'session', value: 'old', domain: '.example.com' });
      manager.addCookie({ name: 'session', value: 'new', domain: '.example.com' });

      const config = manager.getConfig();
      expect(config.cookies).toHaveLength(1);
      expect(config.cookies![0].value).toBe('new');
    });

    it('keeps cookies with same name but different domain', () => {
      manager.addCookie({ name: 'session', value: 'a', domain: '.a.com' });
      manager.addCookie({ name: 'session', value: 'b', domain: '.b.com' });

      const config = manager.getConfig();
      expect(config.cookies).toHaveLength(2);
    });

    it('removes a cookie', () => {
      manager.addCookie({ name: 'session', value: 'abc' });
      manager.addCookie({ name: 'user', value: 'xyz' });

      manager.removeCookie('session');

      const config = manager.getConfig();
      expect(config.cookies).toHaveLength(1);
      expect(config.cookies![0].name).toBe('user');
    });

    it('removes cookie by name and domain', () => {
      manager.addCookie({ name: 'session', value: 'a', domain: '.a.com' });
      manager.addCookie({ name: 'session', value: 'b', domain: '.b.com' });

      manager.removeCookie('session', '.a.com');

      const config = manager.getConfig();
      expect(config.cookies).toHaveLength(1);
      expect(config.cookies![0].domain).toBe('.b.com');
    });

    it('clears all cookies', () => {
      manager.addCookie({ name: 'a', value: '1' });
      manager.addCookie({ name: 'b', value: '2' });

      manager.clearCookies();

      const config = manager.getConfig();
      expect(config.cookies).toHaveLength(0);
    });
  });

  describe('Authentication', () => {
    it('builds bearer auth header', () => {
      manager.setAuth({ type: 'bearer', token: 'my-token' });

      const headers = manager.buildHeaders();
      expect(headers.Authorization).toBe('Bearer my-token');
    });

    it('builds basic auth header', () => {
      manager.setAuth({ type: 'basic', username: 'user', password: 'pass' });

      const headers = manager.buildHeaders();
      const expected = 'Basic ' + Buffer.from('user:pass').toString('base64');
      expect(headers.Authorization).toBe(expected);
    });

    it('builds custom auth header', () => {
      manager.setAuth({
        type: 'custom',
        headerName: 'X-API-Key',
        headerValue: 'secret-key',
      });

      const headers = manager.buildHeaders();
      expect(headers['X-API-Key']).toBe('secret-key');
    });

    it('clears auth', () => {
      manager.setAuth({ type: 'bearer', token: 'token' });
      manager.clearAuth();

      const headers = manager.buildHeaders();
      expect(headers.Authorization).toBeUndefined();
    });

    it('returns empty object for incomplete auth config', () => {
      manager.setAuth({ type: 'bearer' }); // Missing token

      const headers = manager.buildHeaders();
      expect(headers.Authorization).toBeUndefined();
    });
  });

  describe('Custom Headers', () => {
    it('sets a custom header', () => {
      manager.setHeader('X-Custom', 'value');

      const headers = manager.buildHeaders();
      expect(headers['X-Custom']).toBe('value');
    });

    it('removes a custom header', () => {
      manager.setHeader('X-Custom', 'value');
      manager.removeHeader('X-Custom');

      const headers = manager.buildHeaders();
      expect(headers['X-Custom']).toBeUndefined();
    });

    it('includes configured custom headers', () => {
      const configuredManager = new HeaderManager({
        customHeaders: {
          'X-App-Version': '1.0.0',
          'X-Client-Id': 'client-123',
        },
      });

      const headers = configuredManager.buildHeaders();
      expect(headers['X-App-Version']).toBe('1.0.0');
      expect(headers['X-Client-Id']).toBe('client-123');
    });
  });

  describe('Proxy Configuration', () => {
    it('sets proxy', () => {
      manager.setProxy({ server: 'http://proxy.example.com:8080' });

      const applied = manager.getAppliedConfig();
      expect(applied.proxy?.server).toBe('http://proxy.example.com:8080');
    });

    it('sets proxy with authentication', () => {
      manager.setProxy({
        server: 'http://proxy.example.com:8080',
        username: 'proxyuser',
        password: 'proxypass',
      });

      const config = manager.getConfig();
      expect(config.proxy?.username).toBe('proxyuser');
    });

    it('clears proxy', () => {
      manager.setProxy({ server: 'http://proxy.example.com:8080' });
      manager.clearProxy();

      expect(manager.hasProxy()).toBe(false);
    });

    it('checks if proxy is configured', () => {
      expect(manager.hasProxy()).toBe(false);

      manager.setProxy({ server: 'http://proxy.example.com:8080' });
      expect(manager.hasProxy()).toBe(true);
    });
  });

  describe('Header Building', () => {
    it('builds headers with user agent when rotation enabled', () => {
      const configuredManager = new HeaderManager({ rotateUserAgent: true });

      const headers = configuredManager.buildHeaders();
      expect(headers['User-Agent']).toBeDefined();
    });

    it('builds headers with configured user agent', () => {
      const customUA = 'MyApp/1.0';
      const configuredManager = new HeaderManager({ userAgent: customUA });

      const headers = configuredManager.buildHeaders();
      expect(headers['User-Agent']).toBe(customUA);
    });

    it('builds headers with Accept-Language', () => {
      const configuredManager = new HeaderManager({
        acceptLanguage: 'en-US,en;q=0.9',
      });

      const headers = configuredManager.buildHeaders();
      expect(headers['Accept-Language']).toBe('en-US,en;q=0.9');
    });

    it('builds headers with Referer', () => {
      const configuredManager = new HeaderManager({
        referer: 'https://google.com',
      });

      const headers = configuredManager.buildHeaders();
      expect(headers['Referer']).toBe('https://google.com');
    });

    it('builds headers with DNT', () => {
      const configuredManager = new HeaderManager({ doNotTrack: true });

      const headers = configuredManager.buildHeaders();
      expect(headers['DNT']).toBe('1');
    });

    it('extra headers override custom headers', () => {
      const configuredManager = new HeaderManager({
        customHeaders: { 'X-Test': 'custom' },
        extraHeaders: { 'X-Test': 'extra' },
      });

      const headers = configuredManager.buildHeaders();
      expect(headers['X-Test']).toBe('extra');
    });
  });

  describe('Configuration Management', () => {
    it('updates config', () => {
      manager.updateConfig({ userAgent: 'Updated/1.0' });

      const config = manager.getConfig();
      expect(config.userAgent).toBe('Updated/1.0');
    });

    it('gets config as copy', () => {
      const config1 = manager.getConfig();
      const config2 = manager.getConfig();

      expect(config1).not.toBe(config2);
      expect(config1).toEqual(config2);
    });

    it('gets applied config', () => {
      manager.addCookie({ name: 'session', value: 'abc' });
      manager.setHeader('X-Custom', 'value');

      const applied = manager.getAppliedConfig();

      expect(applied.userAgent).toBeDefined();
      expect(applied.cookies).toHaveLength(1);
      expect(applied.headers['X-Custom']).toBe('value');
    });
  });

  describe('Cloning and Reset', () => {
    it('clones manager with state', () => {
      manager.setUserAgent('Custom/1.0');
      manager.addCookie({ name: 'session', value: 'abc' });

      const cloned = manager.clone();

      expect(cloned.getCurrentUserAgent()).toBe('Custom/1.0');
      expect(cloned.getConfig().cookies).toHaveLength(1);
    });

    it('clone is independent', () => {
      manager.setUserAgent('Original/1.0');
      const cloned = manager.clone();

      cloned.setUserAgent('Modified/2.0');

      expect(manager.getCurrentUserAgent()).toBe('Original/1.0');
      expect(cloned.getCurrentUserAgent()).toBe('Modified/2.0');
    });

    it('resets state', () => {
      // Use some unique agents
      manager.getUniqueUserAgent();
      manager.getUniqueUserAgent();

      manager.reset();

      // After reset, should be able to get unique agents again from full pool
      const agents = new Set<string>();
      for (let i = 0; i < 8; i++) {
        agents.add(manager.getUniqueUserAgent());
      }
      expect(agents.size).toBe(8);
    });
  });
});

// ============================================================================
// Factory Function Tests
// ============================================================================

describe('Factory Functions', () => {
  describe('createHeaderManager', () => {
    it('creates minimal manager by default', () => {
      const manager = createHeaderManager();
      const config = manager.getConfig();

      expect(config.rotateUserAgent).toBeUndefined();
    });

    it('creates stealth manager', () => {
      const manager = createHeaderManager('stealth');
      const config = manager.getConfig();

      expect(config.rotateUserAgent).toBe(true);
      expect(config.customHeaders?.['Sec-Fetch-Dest']).toBe('document');
    });

    it('creates mobile manager', () => {
      const manager = createHeaderManager('mobile');
      const config = manager.getConfig();

      expect(config.userAgent).toContain('Android');
    });

    it('creates API manager', () => {
      const manager = createHeaderManager('api');
      const headers = manager.buildHeaders();

      expect(headers['Accept']).toBe('application/json');
      expect(headers['Content-Type']).toBe('application/json');
    });
  });

  describe('bearerAuth', () => {
    it('creates bearer auth config', () => {
      const auth = bearerAuth('my-token');

      expect(auth.type).toBe('bearer');
      expect(auth.token).toBe('my-token');
    });
  });

  describe('basicAuth', () => {
    it('creates basic auth config', () => {
      const auth = basicAuth('user', 'pass');

      expect(auth.type).toBe('basic');
      expect(auth.username).toBe('user');
      expect(auth.password).toBe('pass');
    });
  });

  describe('customAuth', () => {
    it('creates custom auth config', () => {
      const auth = customAuth('X-API-Key', 'secret');

      expect(auth.type).toBe('custom');
      expect(auth.headerName).toBe('X-API-Key');
      expect(auth.headerValue).toBe('secret');
    });
  });

  describe('createCookie', () => {
    it('creates simple cookie', () => {
      const cookie = createCookie('session', 'abc123');

      expect(cookie.name).toBe('session');
      expect(cookie.value).toBe('abc123');
    });

    it('creates cookie with options', () => {
      const cookie = createCookie('session', 'abc123', {
        domain: '.example.com',
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'Strict',
      });

      expect(cookie.domain).toBe('.example.com');
      expect(cookie.httpOnly).toBe(true);
      expect(cookie.sameSite).toBe('Strict');
    });
  });

  describe('createProxy', () => {
    it('creates simple proxy config', () => {
      const proxy = createProxy('http://proxy.example.com:8080');

      expect(proxy.server).toBe('http://proxy.example.com:8080');
    });

    it('creates proxy with authentication', () => {
      const proxy = createProxy('http://proxy.example.com:8080', {
        username: 'user',
        password: 'pass',
        bypass: ['localhost', '127.0.0.1'],
      });

      expect(proxy.username).toBe('user');
      expect(proxy.bypass).toContain('localhost');
    });
  });
});

// ============================================================================
// Integration Tests
// ============================================================================

describe('HeaderManager Integration', () => {
  it('handles complex configuration', () => {
    const manager = new HeaderManager({
      userAgent: USER_AGENTS.chrome_windows,
      acceptLanguage: 'en-US,en;q=0.9',
      referer: 'https://google.com',
      doNotTrack: true,
      auth: bearerAuth('my-api-token'),
      customHeaders: {
        'X-Request-Id': 'req-123',
      },
      cookies: [
        createCookie('session', 'abc', { domain: '.example.com' }),
        createCookie('preferences', 'dark', { path: '/' }),
      ],
      proxy: createProxy('http://proxy:8080', { username: 'user', password: 'pass' }),
    });

    const applied = manager.getAppliedConfig();

    expect(applied.userAgent).toBe(USER_AGENTS.chrome_windows);
    expect(applied.cookies).toHaveLength(2);
    expect(applied.headers['Authorization']).toBe('Bearer my-api-token');
    expect(applied.headers['X-Request-Id']).toBe('req-123');
    expect(applied.headers['Accept-Language']).toBe('en-US,en;q=0.9');
    expect(applied.headers['Referer']).toBe('https://google.com');
    expect(applied.headers['DNT']).toBe('1');
    expect(applied.proxy?.server).toBe('http://proxy:8080');
  });

  it('stealth configuration appears browser-like', () => {
    const manager = createHeaderManager('stealth');
    const headers = manager.buildHeaders();

    // Should have browser-like headers
    expect(headers['User-Agent']).toBeDefined();
    expect(headers['Accept']).toContain('text/html');
    expect(headers['Accept-Encoding']).toBeDefined();
    expect(headers['Sec-Fetch-Dest']).toBe('document');
    expect(headers['Sec-Fetch-Mode']).toBe('navigate');
  });
});
