/**
 * US-07-001: Browser Session Management
 * TDD Tests - Write failing tests first, then implement
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BrowserSessionManager, BrowserSession } from '../src/session';
import { BrowserError } from '../src/types';

describe('BrowserSessionManager', () => {
  let manager: BrowserSessionManager;

  beforeEach(() => {
    manager = new BrowserSessionManager({
      headless: true,
      sessionTimeoutMs: 5000,
    });
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('createSession', () => {
    it('creates a new session with unique ID', async () => {
      const session = await manager.createSession('agent-1');

      expect(session).toBeDefined();
      expect(session.id).toBeDefined();
      expect(session.id).toMatch(/^[a-f0-9-]{36}$/); // UUID format
    });

    it('assigns session to the correct agent', async () => {
      const session = await manager.createSession('agent-123');

      const info = manager.getSessionInfo(session.id);
      expect(info?.agentId).toBe('agent-123');
    });

    it('creates sessions with active state', async () => {
      const session = await manager.createSession('agent-1');

      const info = manager.getSessionInfo(session.id);
      expect(info?.state).toBe('active');
    });

    it('sets createdAt timestamp', async () => {
      const before = new Date();
      const session = await manager.createSession('agent-1');
      const after = new Date();

      const info = manager.getSessionInfo(session.id);
      expect(info?.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(info?.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('sets lastActivityAt to creation time', async () => {
      const session = await manager.createSession('agent-1');

      const info = manager.getSessionInfo(session.id);
      expect(info?.lastActivityAt).toEqual(info?.createdAt);
    });

    it('initializes currentUrl as null', async () => {
      const session = await manager.createSession('agent-1');

      const info = manager.getSessionInfo(session.id);
      expect(info?.currentUrl).toBeNull();
    });

    it('applies custom viewport settings', async () => {
      const session = await manager.createSession('agent-1', {
        viewportWidth: 1920,
        viewportHeight: 1080,
      });

      expect(session).toBeDefined();
      // Session should be configured with the viewport
    });

    it('creates isolated sessions for same agent', async () => {
      const session1 = await manager.createSession('agent-1');
      const session2 = await manager.createSession('agent-1');

      expect(session1.id).not.toBe(session2.id);
    });
  });

  describe('getSession', () => {
    it('retrieves existing session by ID', async () => {
      const created = await manager.createSession('agent-1');
      const retrieved = manager.getSession(created.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(created.id);
    });

    it('returns undefined for non-existent session', () => {
      const session = manager.getSession('non-existent-id');

      expect(session).toBeUndefined();
    });

    it('returns undefined for destroyed session', async () => {
      const session = await manager.createSession('agent-1');
      await manager.destroySession(session.id);

      const retrieved = manager.getSession(session.id);
      expect(retrieved).toBeUndefined();
    });
  });

  describe('getSessionInfo', () => {
    it('returns session info without exposing internals', async () => {
      const session = await manager.createSession('agent-1');
      const info = manager.getSessionInfo(session.id);

      expect(info).toHaveProperty('id');
      expect(info).toHaveProperty('agentId');
      expect(info).toHaveProperty('createdAt');
      expect(info).toHaveProperty('lastActivityAt');
      expect(info).toHaveProperty('currentUrl');
      expect(info).toHaveProperty('state');
    });

    it('returns undefined for non-existent session', () => {
      const info = manager.getSessionInfo('non-existent');
      expect(info).toBeUndefined();
    });
  });

  describe('destroySession', () => {
    it('destroys existing session', async () => {
      const session = await manager.createSession('agent-1');
      await manager.destroySession(session.id);

      expect(manager.getSession(session.id)).toBeUndefined();
    });

    it('is idempotent - destroying twice does not throw', async () => {
      const session = await manager.createSession('agent-1');
      await manager.destroySession(session.id);

      // Should not throw
      await expect(manager.destroySession(session.id)).resolves.not.toThrow();
    });

    it('cleans up browser resources', async () => {
      const session = await manager.createSession('agent-1');
      await manager.destroySession(session.id);

      // Attempting to use the session should fail
      await expect(session.getCurrentUrl()).rejects.toThrow(BrowserError);
    });
  });

  describe('listSessions', () => {
    it('returns empty array when no sessions', () => {
      const sessions = manager.listSessions('agent-1');
      expect(sessions).toEqual([]);
    });

    it('returns sessions for specific agent', async () => {
      await manager.createSession('agent-1');
      await manager.createSession('agent-1');
      await manager.createSession('agent-2');

      const sessions = manager.listSessions('agent-1');
      expect(sessions).toHaveLength(2);
      expect(sessions.every((s) => s.agentId === 'agent-1')).toBe(true);
    });

    it('does not include destroyed sessions', async () => {
      const session1 = await manager.createSession('agent-1');
      await manager.createSession('agent-1');
      await manager.destroySession(session1.id);

      const sessions = manager.listSessions('agent-1');
      expect(sessions).toHaveLength(1);
    });
  });

  describe('session timeout', () => {
    it('marks session as idle after inactivity', async () => {
      vi.useFakeTimers();

      const manager = new BrowserSessionManager({
        headless: true,
        sessionTimeoutMs: 1000,
      });

      const session = await manager.createSession('agent-1');

      // Advance time past timeout
      vi.advanceTimersByTime(1500);

      const info = manager.getSessionInfo(session.id);
      expect(info?.state).toBe('idle');

      await manager.cleanup();
      vi.useRealTimers();
    });

    it('keeps session active on activity', async () => {
      vi.useFakeTimers();

      const manager = new BrowserSessionManager({
        headless: true,
        sessionTimeoutMs: 1000,
      });

      const session = await manager.createSession('agent-1');

      // Activity before timeout
      vi.advanceTimersByTime(500);
      manager.touchSession(session.id);

      vi.advanceTimersByTime(500);
      manager.touchSession(session.id);

      vi.advanceTimersByTime(500);

      const info = manager.getSessionInfo(session.id);
      expect(info?.state).toBe('active');

      await manager.cleanup();
      vi.useRealTimers();
    });
  });

  describe('cleanup', () => {
    it('destroys all sessions', async () => {
      await manager.createSession('agent-1');
      await manager.createSession('agent-2');
      await manager.createSession('agent-3');

      await manager.cleanup();

      expect(manager.listSessions('agent-1')).toHaveLength(0);
      expect(manager.listSessions('agent-2')).toHaveLength(0);
      expect(manager.listSessions('agent-3')).toHaveLength(0);
    });

    it('closes browser instance', async () => {
      await manager.createSession('agent-1');
      await manager.cleanup();

      // Creating new session should require new browser
      const newManager = new BrowserSessionManager({ headless: true });
      const session = await newManager.createSession('agent-1');
      expect(session).toBeDefined();
      await newManager.cleanup();
    });
  });
});

describe('BrowserSession', () => {
  let manager: BrowserSessionManager;
  let session: BrowserSession;

  beforeEach(async () => {
    manager = new BrowserSessionManager({ headless: true });
    session = await manager.createSession('agent-test');
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('getCurrentUrl', () => {
    it('returns null for new session', async () => {
      const url = await session.getCurrentUrl();
      expect(url).toBeNull();
    });

    it('throws for destroyed session', async () => {
      await manager.destroySession(session.id);

      await expect(session.getCurrentUrl()).rejects.toThrow(BrowserError);
      await expect(session.getCurrentUrl()).rejects.toMatchObject({
        code: 'SESSION_DESTROYED',
      });
    });
  });

  describe('isActive', () => {
    it('returns true for active session', () => {
      expect(session.isActive()).toBe(true);
    });

    it('returns false for destroyed session', async () => {
      await manager.destroySession(session.id);
      expect(session.isActive()).toBe(false);
    });
  });
});

describe('BrowserSessionManager with mock browser', () => {
  it('uses mock browser when configured', async () => {
    const manager = new BrowserSessionManager({
      useMock: true,
    });

    const session = await manager.createSession('agent-1');
    expect(session).toBeDefined();

    // Mock should work without real Playwright
    const url = await session.getCurrentUrl();
    expect(url).toBeNull();

    await manager.cleanup();
  });
});
