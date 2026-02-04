/**
 * @cnidarian/browser - Sandboxed browser automation with Playwright
 *
 * Provides isolated browser sessions for AI agents to interact with web pages.
 *
 * @example
 * ```typescript
 * import { BrowserSessionManager } from '@cnidarian/browser';
 *
 * const manager = new BrowserSessionManager({ headless: true });
 * const session = await manager.createSession('agent-1');
 *
 * await session.navigate('https://example.com');
 * const text = await session.extractText();
 * const screenshot = await session.screenshot();
 *
 * await manager.destroySession(session.id);
 * ```
 */

// Types
export * from './types';

// Session management
export { BrowserSessionManager, BrowserSession } from './session';
export type { BrowserSessionManagerConfig } from './session';

// Header management
export {
  HeaderManager,
  createHeaderManager,
  bearerAuth,
  basicAuth,
  customAuth,
  createCookie,
  createProxy,
  USER_AGENTS,
  USER_AGENT_CATEGORIES,
} from './headers';
export type {
  HeaderConfig,
  Cookie,
  ProxyConfig,
  AuthConfig,
  AppliedHeaders,
  UserAgentKey,
} from './headers';
