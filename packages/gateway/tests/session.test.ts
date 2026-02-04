/**
 * Session Manager Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SessionManager, createSessionKey } from '../src/session.js';

describe('createSessionKey', () => {
  it('creates unique key from channel and userId', () => {
    expect(createSessionKey('telegram', 'user-1')).toBe('telegram:user-1');
    expect(createSessionKey('discord', 'user-2')).toBe('discord:user-2');
  });
});

describe('SessionManager', () => {
  let manager: SessionManager;

  beforeEach(() => {
    manager = new SessionManager({
      defaultAgentId: 'test-agent',
      sessionTimeoutMs: 1000, // 1 second for testing
    });
  });

  afterEach(async () => {
    await manager.cleanup();
  });

  describe('getOrCreateSession', () => {
    it('creates new session', async () => {
      const session = await manager.getOrCreateSession('telegram', 'user-1');

      expect(session.id).toBeDefined();
      expect(session.agentId).toBe('test-agent');
      expect(session.channel).toBe('telegram');
      expect(session.userId).toBe('user-1');
      expect(session.isActive).toBe(true);
    });

    it('returns existing session', async () => {
      const session1 = await manager.getOrCreateSession('telegram', 'user-1');
      const session2 = await manager.getOrCreateSession('telegram', 'user-1');

      expect(session1.id).toBe(session2.id);
    });

    it('creates separate sessions for different users', async () => {
      const session1 = await manager.getOrCreateSession('telegram', 'user-1');
      const session2 = await manager.getOrCreateSession('telegram', 'user-2');

      expect(session1.id).not.toBe(session2.id);
    });

    it('creates separate sessions for different channels', async () => {
      const session1 = await manager.getOrCreateSession('telegram', 'user-1');
      const session2 = await manager.getOrCreateSession('discord', 'user-1');

      expect(session1.id).not.toBe(session2.id);
    });

    it('includes username in metadata', async () => {
      const session = await manager.getOrCreateSession(
        'telegram',
        'user-1',
        'john_doe'
      );

      expect(session.metadata?.username).toBe('john_doe');
    });

    it('updates lastActivityAt on access', async () => {
      const session1 = await manager.getOrCreateSession('telegram', 'user-1');
      const firstActivity = session1.lastActivityAt;

      await new Promise((r) => setTimeout(r, 10));

      const session2 = await manager.getOrCreateSession('telegram', 'user-1');

      expect(session2.lastActivityAt.getTime()).toBeGreaterThan(
        firstActivity.getTime()
      );
    });
  });

  describe('getState / updateState', () => {
    it('returns undefined for unknown session', () => {
      const state = manager.getState('telegram', 'unknown');

      expect(state).toBeUndefined();
    });

    it('returns empty state for new session', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');
      const state = manager.getState('telegram', 'user-1');

      expect(state?.messages).toEqual([]);
    });

    it('updates state', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');

      manager.updateState('telegram', 'user-1', {
        messages: [{ role: 'user', content: 'Hello' }],
      });

      const state = manager.getState('telegram', 'user-1');

      expect(state?.messages).toHaveLength(1);
      expect(state?.messages[0].content).toBe('Hello');
    });
  });

  describe('addMessage', () => {
    it('adds message to state', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');

      manager.addMessage('telegram', 'user-1', 'user', 'Hello');
      manager.addMessage('telegram', 'user-1', 'assistant', 'Hi there!');

      const state = manager.getState('telegram', 'user-1');

      expect(state?.messages).toHaveLength(2);
      expect(state?.messages[0]).toEqual({ role: 'user', content: 'Hello' });
      expect(state?.messages[1]).toEqual({
        role: 'assistant',
        content: 'Hi there!',
      });
    });
  });

  describe('endSession', () => {
    it('marks session as inactive', async () => {
      const session = await manager.getOrCreateSession('telegram', 'user-1');
      expect(session.isActive).toBe(true);

      await manager.endSession('telegram', 'user-1');

      expect(session.isActive).toBe(false);
    });

    it('removes from active sessions', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');
      expect(manager.getActiveSessions()).toHaveLength(1);

      await manager.endSession('telegram', 'user-1');

      // Session is still in map but not active
      expect(
        manager.getActiveSessions().filter((s) => s.isActive)
      ).toHaveLength(0);
    });
  });

  describe('session timeout', () => {
    it('ends session after timeout', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');

      // Wait for timeout
      await new Promise((r) => setTimeout(r, 1500));

      const sessions = manager.getActiveSessions();
      const activeSession = sessions.find(
        (s) => s.channel === 'telegram' && s.userId === 'user-1' && s.isActive
      );

      expect(activeSession).toBeUndefined();
    });

    it('resets timeout on activity', async () => {
      // Use a longer timeout for this test
      const longTimeoutManager = new SessionManager({
        defaultAgentId: 'test-agent',
        sessionTimeoutMs: 2000, // 2 seconds
      });

      await longTimeoutManager.getOrCreateSession('telegram', 'user-1');

      // Activity before timeout
      await new Promise((r) => setTimeout(r, 500));
      longTimeoutManager.addMessage('telegram', 'user-1', 'user', 'Hello');

      // Wait more but less than full timeout from last activity
      await new Promise((r) => setTimeout(r, 1000));

      // Should still be active (timeout resets on activity)
      const sessions = longTimeoutManager.getActiveSessions();
      const activeSession = sessions.find(
        (s) => s.channel === 'telegram' && s.userId === 'user-1' && s.isActive
      );

      expect(activeSession).toBeDefined();

      await longTimeoutManager.cleanup();
    });
  });

  describe('getActiveSessions', () => {
    it('returns all active sessions', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');
      await manager.getOrCreateSession('discord', 'user-2');

      const sessions = manager.getActiveSessions();

      expect(sessions).toHaveLength(2);
    });

    it('excludes ended sessions', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');
      await manager.getOrCreateSession('discord', 'user-2');
      await manager.endSession('telegram', 'user-1');

      const sessions = manager.getActiveSessions();

      expect(sessions.filter((s) => s.isActive)).toHaveLength(1);
    });
  });

  describe('cleanup', () => {
    it('ends all sessions', async () => {
      await manager.getOrCreateSession('telegram', 'user-1');
      await manager.getOrCreateSession('discord', 'user-2');

      await manager.cleanup();

      const sessions = manager.getActiveSessions();
      expect(sessions.filter((s) => s.isActive)).toHaveLength(0);
    });
  });

  describe('with memory client', () => {
    it('calls memory client on session start', async () => {
      const mockMemoryClient = {
        startSession: vi.fn().mockResolvedValue({ id: 'mem-session-1' }),
        endSession: vi.fn().mockResolvedValue(undefined),
        getSession: vi.fn().mockResolvedValue(null),
        saveCheckpoint: vi.fn().mockResolvedValue({ id: 'cp-1' }),
        loadCheckpoint: vi.fn().mockResolvedValue(null),
        pruneCheckpoints: vi.fn().mockResolvedValue(0),
      };

      const managerWithMemory = new SessionManager({
        defaultAgentId: 'test-agent',
        memoryClient: mockMemoryClient,
      });

      const session = await managerWithMemory.getOrCreateSession(
        'telegram',
        'user-1'
      );

      expect(mockMemoryClient.startSession).toHaveBeenCalledWith(
        'test-agent',
        'telegram',
        'user-1'
      );
      expect(session.id).toBe('mem-session-1');

      await managerWithMemory.cleanup();
    });

    it('saves checkpoint on session end', async () => {
      const mockMemoryClient = {
        startSession: vi.fn().mockResolvedValue({ id: 'mem-session-1' }),
        endSession: vi.fn().mockResolvedValue(undefined),
        getSession: vi.fn().mockResolvedValue(null),
        saveCheckpoint: vi.fn().mockResolvedValue({ id: 'cp-1' }),
        loadCheckpoint: vi.fn().mockResolvedValue(null),
        pruneCheckpoints: vi.fn().mockResolvedValue(0),
      };

      const managerWithMemory = new SessionManager({
        defaultAgentId: 'test-agent',
        memoryClient: mockMemoryClient,
      });

      await managerWithMemory.getOrCreateSession('telegram', 'user-1');
      await managerWithMemory.endSession('telegram', 'user-1');

      expect(mockMemoryClient.saveCheckpoint).toHaveBeenCalled();
      expect(mockMemoryClient.endSession).toHaveBeenCalled();

      await managerWithMemory.cleanup();
    });
  });
});
