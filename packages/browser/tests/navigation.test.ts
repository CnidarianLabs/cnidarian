/**
 * US-07-002: Navigation and Screenshots
 * TDD Tests - Navigate to URLs and capture visual state
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { BrowserSessionManager, BrowserSession } from '../src/session';
import { BrowserError } from '../src/types';

describe('Navigation', () => {
  let manager: BrowserSessionManager;
  let session: BrowserSession;

  beforeEach(async () => {
    manager = new BrowserSessionManager({ useMock: true });
    session = await manager.createSession('agent-test');
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('navigate', () => {
    it('navigates to a URL', async () => {
      const result = await session.navigate('https://example.com');

      expect(result.success).toBe(true);
      expect(result.url).toBe('https://example.com');
    });

    it('returns final URL after redirects', async () => {
      const result = await session.navigate('https://example.com/redirect');

      expect(result.url).toMatch(/^https:\/\//);
    });

    it('returns HTTP status code', async () => {
      const result = await session.navigate('https://example.com');

      expect(result.status).toBe(200);
    });

    it('returns load time', async () => {
      const result = await session.navigate('https://example.com');

      expect(result.loadTimeMs).toBeGreaterThanOrEqual(0);
    });

    it('updates currentUrl after navigation', async () => {
      await session.navigate('https://example.com');

      const url = await session.getCurrentUrl();
      expect(url).toBe('https://example.com');
    });

    it('supports waitUntil option', async () => {
      const result = await session.navigate('https://example.com', {
        waitUntil: 'domcontentloaded',
      });

      expect(result.success).toBe(true);
    });

    it('supports timeout option', async () => {
      const result = await session.navigate('https://example.com', {
        timeout: 5000,
      });

      expect(result.success).toBe(true);
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.navigate('https://example.com')).rejects.toThrow(
        BrowserError
      );
    });

    it('handles navigation failure', async () => {
      // Mock will simulate failure for specific URL
      const result = await session.navigate('https://fail.example.com');

      expect(result.success).toBe(false);
    });

    it('validates URL format', async () => {
      await expect(session.navigate('not-a-url')).rejects.toThrow(BrowserError);
    });

    it('blocks disallowed URLs', async () => {
      // file:// protocol should be blocked
      await expect(session.navigate('file:///etc/passwd')).rejects.toThrow(
        BrowserError
      );
      await expect(session.navigate('file:///etc/passwd')).rejects.toMatchObject({
        code: 'URL_NOT_ALLOWED',
      });
    });

    it('touches session on activity', async () => {
      const infoBefore = manager.getSessionInfo(session.id);
      const lastActivityBefore = infoBefore!.lastActivityAt;

      // Wait a bit
      await new Promise((r) => setTimeout(r, 10));

      await session.navigate('https://example.com');

      const infoAfter = manager.getSessionInfo(session.id);
      expect(infoAfter!.lastActivityAt.getTime()).toBeGreaterThan(
        lastActivityBefore.getTime()
      );
    });
  });

  describe('goBack', () => {
    it('goes back in history', async () => {
      await session.navigate('https://example.com/page1');
      await session.navigate('https://example.com/page2');

      const result = await session.goBack();

      expect(result.success).toBe(true);
      expect(result.url).toBe('https://example.com/page1');
    });

    it('returns failure when no history', async () => {
      const result = await session.goBack();

      expect(result.success).toBe(false);
    });
  });

  describe('goForward', () => {
    it('goes forward in history', async () => {
      await session.navigate('https://example.com/page1');
      await session.navigate('https://example.com/page2');
      await session.goBack();

      const result = await session.goForward();

      expect(result.success).toBe(true);
      expect(result.url).toBe('https://example.com/page2');
    });

    it('returns failure when no forward history', async () => {
      await session.navigate('https://example.com');

      const result = await session.goForward();

      expect(result.success).toBe(false);
    });
  });

  describe('reload', () => {
    it('reloads current page', async () => {
      await session.navigate('https://example.com');

      const result = await session.reload();

      expect(result.success).toBe(true);
      expect(result.url).toBe('https://example.com');
    });

    it('returns failure when no page loaded', async () => {
      const result = await session.reload();

      expect(result.success).toBe(false);
    });
  });
});

describe('Screenshots', () => {
  let manager: BrowserSessionManager;
  let session: BrowserSession;

  beforeEach(async () => {
    manager = new BrowserSessionManager({ useMock: true });
    session = await manager.createSession('agent-test');
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('screenshot', () => {
    it('captures screenshot of current page', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot();

      expect(result.data).toBeDefined();
      expect(typeof result.data).toBe('string');
    });

    it('returns PNG format by default', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot();

      expect(result.format).toBe('png');
    });

    it('supports JPEG format', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot({ format: 'jpeg' });

      expect(result.format).toBe('jpeg');
    });

    it('supports quality option for JPEG', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot({ format: 'jpeg', quality: 80 });

      expect(result.format).toBe('jpeg');
    });

    it('supports fullPage option', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot({ fullPage: true });

      expect(result.data).toBeDefined();
    });

    it('supports clip region', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot({
        clip: { x: 0, y: 0, width: 100, height: 100 },
      });

      expect(result.data).toBeDefined();
    });

    it('returns viewport dimensions', async () => {
      await session.navigate('https://example.com');
      const result = await session.screenshot();

      expect(result.viewport).toBeDefined();
      expect(result.viewport.width).toBeGreaterThan(0);
      expect(result.viewport.height).toBeGreaterThan(0);
    });

    it('returns timestamp', async () => {
      await session.navigate('https://example.com');
      const before = new Date();
      const result = await session.screenshot();
      const after = new Date();

      expect(result.timestamp.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(result.timestamp.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('throws for destroyed session', async () => {
      await session.navigate('https://example.com');
      await manager.destroySession(session.id);

      await expect(session.screenshot()).rejects.toThrow(BrowserError);
    });

    it('throws when no page loaded', async () => {
      await expect(session.screenshot()).rejects.toThrow(BrowserError);
      await expect(session.screenshot()).rejects.toMatchObject({
        code: 'SCREENSHOT_FAILED',
      });
    });

    it('touches session on activity', async () => {
      await session.navigate('https://example.com');

      const infoBefore = manager.getSessionInfo(session.id);
      const lastActivityBefore = infoBefore!.lastActivityAt;

      await new Promise((r) => setTimeout(r, 10));
      await session.screenshot();

      const infoAfter = manager.getSessionInfo(session.id);
      expect(infoAfter!.lastActivityAt.getTime()).toBeGreaterThan(
        lastActivityBefore.getTime()
      );
    });
  });
});
