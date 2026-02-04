/**
 * Session Manager
 *
 * Manages user sessions across channels with checkpoint support.
 */

import type { Channel } from '@cnidarian/core';
import type { SessionInfo, MemoryClient } from './types.js';

// ============================================================================
// Session Key
// ============================================================================

/**
 * Create a unique key for a session based on channel and user
 */
export function createSessionKey(channel: Channel, userId: string): string {
  return `${channel}:${userId}`;
}

// ============================================================================
// Session State
// ============================================================================

export interface SessionState {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  memories?: string[];
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Session Manager
// ============================================================================

export interface SessionManagerConfig {
  /** Memory client for persistence */
  memoryClient?: MemoryClient;
  /** Default agent ID */
  defaultAgentId: string;
  /** Session timeout in ms (default: 30 minutes) */
  sessionTimeoutMs?: number;
  /** How many checkpoints to keep per session */
  checkpointRetention?: number;
}

export class SessionManager {
  private sessions: Map<string, SessionInfo> = new Map();
  private states: Map<string, SessionState> = new Map();
  private memoryClient?: MemoryClient;
  private defaultAgentId: string;
  private sessionTimeoutMs: number;
  private checkpointRetention: number;
  private timeoutHandles: Map<string, NodeJS.Timeout> = new Map();

  constructor(config: SessionManagerConfig) {
    this.memoryClient = config.memoryClient;
    this.defaultAgentId = config.defaultAgentId;
    this.sessionTimeoutMs = config.sessionTimeoutMs ?? 30 * 60 * 1000; // 30 min
    this.checkpointRetention = config.checkpointRetention ?? 10;
  }

  /**
   * Get or create a session for a user
   */
  async getOrCreateSession(
    channel: Channel,
    userId: string,
    username?: string
  ): Promise<SessionInfo> {
    const key = createSessionKey(channel, userId);
    let session = this.sessions.get(key);

    if (session && session.isActive) {
      // Update last activity
      session.lastActivityAt = new Date();
      this.resetTimeout(key);
      return session;
    }

    // Create new session
    const now = new Date();
    const sessionId = this.memoryClient
      ? (await this.memoryClient.startSession(this.defaultAgentId, channel, userId)).id
      : `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    session = {
      id: sessionId,
      agentId: this.defaultAgentId,
      channel,
      userId,
      startedAt: now,
      lastActivityAt: now,
      isActive: true,
      metadata: username ? { username } : undefined,
    };

    this.sessions.set(key, session);
    this.states.set(key, { messages: [] });
    this.resetTimeout(key);

    // Try to restore from checkpoint
    await this.restoreFromCheckpoint(session);

    return session;
  }

  /**
   * Get session state (messages, memories)
   */
  getState(channel: Channel, userId: string): SessionState | undefined {
    const key = createSessionKey(channel, userId);
    return this.states.get(key);
  }

  /**
   * Update session state
   */
  updateState(
    channel: Channel,
    userId: string,
    update: Partial<SessionState>
  ): void {
    const key = createSessionKey(channel, userId);
    const current = this.states.get(key) ?? { messages: [] };
    this.states.set(key, { ...current, ...update });

    // Update last activity
    const session = this.sessions.get(key);
    if (session) {
      session.lastActivityAt = new Date();
      this.resetTimeout(key);
    }
  }

  /**
   * Add a message to the session
   */
  addMessage(
    channel: Channel,
    userId: string,
    role: 'user' | 'assistant',
    content: string
  ): void {
    const key = createSessionKey(channel, userId);
    const state = this.states.get(key) ?? { messages: [] };
    state.messages.push({ role, content });
    this.states.set(key, state);
  }

  /**
   * Save checkpoint for a session
   */
  async saveCheckpoint(channel: Channel, userId: string): Promise<void> {
    if (!this.memoryClient) return;

    const key = createSessionKey(channel, userId);
    const session = this.sessions.get(key);
    const state = this.states.get(key);

    if (!session || !state) return;

    await this.memoryClient.saveCheckpoint(
      session.id,
      state as unknown as Record<string, unknown>
    );
    await this.memoryClient.pruneCheckpoints(
      session.id,
      this.checkpointRetention
    );
  }

  /**
   * Restore session from checkpoint
   */
  private async restoreFromCheckpoint(session: SessionInfo): Promise<boolean> {
    if (!this.memoryClient) return false;

    try {
      const checkpoint = await this.memoryClient.loadCheckpoint(session.id);
      if (checkpoint?.stateJson) {
        const key = createSessionKey(session.channel, session.userId);
        this.states.set(key, checkpoint.stateJson as unknown as SessionState);
        return true;
      }
    } catch (error) {
      console.error('Failed to restore checkpoint:', error);
    }

    return false;
  }

  /**
   * End a session
   */
  async endSession(channel: Channel, userId: string): Promise<void> {
    const key = createSessionKey(channel, userId);
    const session = this.sessions.get(key);

    if (!session) return;

    // Save final checkpoint
    await this.saveCheckpoint(channel, userId);

    // End session in memory service
    if (this.memoryClient) {
      await this.memoryClient.endSession(session.id);
    }

    // Mark inactive
    session.isActive = false;

    // Clear timeout
    const timeout = this.timeoutHandles.get(key);
    if (timeout) {
      clearTimeout(timeout);
      this.timeoutHandles.delete(key);
    }
  }

  /**
   * Reset session timeout
   */
  private resetTimeout(key: string): void {
    // Clear existing timeout
    const existing = this.timeoutHandles.get(key);
    if (existing) {
      clearTimeout(existing);
    }

    // Set new timeout
    const timeout = setTimeout(async () => {
      const session = this.sessions.get(key);
      if (session) {
        await this.endSession(session.channel, session.userId);
      }
    }, this.sessionTimeoutMs);

    this.timeoutHandles.set(key, timeout);
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): SessionInfo[] {
    return Array.from(this.sessions.values()).filter((s) => s.isActive);
  }

  /**
   * Get session by ID
   */
  getSessionById(sessionId: string): SessionInfo | undefined {
    return Array.from(this.sessions.values()).find((s) => s.id === sessionId);
  }

  /**
   * Clean up all sessions
   */
  async cleanup(): Promise<void> {
    for (const [_key, session] of this.sessions) {
      if (session.isActive) {
        await this.endSession(session.channel, session.userId);
      }
    }

    // Clear all timeouts
    for (const timeout of this.timeoutHandles.values()) {
      clearTimeout(timeout);
    }
    this.timeoutHandles.clear();
  }
}
