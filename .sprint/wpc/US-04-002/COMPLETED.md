# US-04-002: Session Lifecycle

**Story**: As an agent, I want sessions managed across reconnections, so that context persists.

**Sprint**: 04 - Gateway Integration
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/gateway/src/session.ts` - SessionManager class
- `/packages/gateway/tests/session.test.ts` - Session management tests

### Acceptance Criteria Met
- [x] Session created on first message
- [x] Session restored from checkpoint on reconnect
- [x] Session ended after inactivity timeout
- [x] Memory flushed to long-term on session end (via checkpoint)

---

## SessionManager Implementation

```typescript
// packages/gateway/src/session.ts
export interface SessionState {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  memories?: string[];
  metadata?: Record<string, unknown>;
}

export interface SessionManagerConfig {
  memoryClient?: MemoryClient;
  defaultAgentId: string;
  sessionTimeoutMs?: number;
  checkpointRetention?: number;
}

export class SessionManager {
  private sessions: Map<string, SessionInfo> = new Map();
  private states: Map<string, SessionState> = new Map();
  private timeoutHandles: Map<string, NodeJS.Timeout> = new Map();

  async getOrCreateSession(
    channel: Channel,
    userId: string,
    username?: string
  ): Promise<SessionInfo> {
    const key = createSessionKey(channel, userId);
    let session = this.sessions.get(key);

    if (session && session.isActive) {
      session.lastActivityAt = new Date();
      this.resetTimeout(key);
      return session;
    }

    // Create new session (with memory client if available)
    const sessionId = this.memoryClient
      ? (await this.memoryClient.startSession(this.defaultAgentId, channel, userId)).id
      : `session-${Date.now()}`;

    session = {
      id: sessionId,
      agentId: this.defaultAgentId,
      channel,
      userId,
      startedAt: new Date(),
      lastActivityAt: new Date(),
      isActive: true,
      metadata: username ? { username } : undefined,
    };

    this.sessions.set(key, session);
    this.states.set(key, { messages: [] });
    this.resetTimeout(key);

    // Restore from checkpoint if available
    await this.restoreFromCheckpoint(session);

    return session;
  }

  addMessage(channel: Channel, userId: string, role: 'user' | 'assistant', content: string): void {
    const key = createSessionKey(channel, userId);
    const state = this.states.get(key) ?? { messages: [] };
    state.messages.push({ role, content });
    this.states.set(key, state);
  }

  async saveCheckpoint(channel: Channel, userId: string): Promise<void> {
    if (!this.memoryClient) return;
    const session = this.sessions.get(createSessionKey(channel, userId));
    const state = this.states.get(createSessionKey(channel, userId));
    if (session && state) {
      await this.memoryClient.saveCheckpoint(session.id, state as unknown as Record<string, unknown>);
    }
  }

  async endSession(channel: Channel, userId: string): Promise<void> {
    const key = createSessionKey(channel, userId);
    const session = this.sessions.get(key);
    if (!session) return;

    await this.saveCheckpoint(channel, userId);
    if (this.memoryClient) {
      await this.memoryClient.endSession(session.id);
    }
    session.isActive = false;
  }
}

export function createSessionKey(channel: Channel, userId: string): string {
  return `${channel}:${userId}`;
}
```

---

## Test Results

```
✓ tests/session.test.ts (20 tests)
  ✓ createSessionKey - creates unique key from channel and userId
  ✓ getOrCreateSession - creates new session
  ✓ getOrCreateSession - returns existing session
  ✓ getOrCreateSession - creates separate sessions for different users
  ✓ getOrCreateSession - creates separate sessions for different channels
  ✓ getOrCreateSession - includes username in metadata
  ✓ getOrCreateSession - updates lastActivityAt on access
  ✓ getState - returns undefined for unknown session
  ✓ getState - returns empty state for new session
  ✓ updateState - updates state
  ✓ addMessage - adds message to state
  ✓ endSession - marks session as inactive
  ✓ endSession - removes from active sessions
  ✓ session timeout - ends session after timeout
  ✓ session timeout - resets timeout on activity
  ✓ getActiveSessions - returns all active sessions
  ✓ getActiveSessions - excludes ended sessions
  ✓ cleanup - ends all sessions
  ✓ with memory client - calls memory client on session start
  ✓ with memory client - saves checkpoint on session end
```

---

## Notes

- Sessions keyed by `${channel}:${userId}` for isolation
- Timeout auto-ends inactive sessions (default 30 min)
- Activity resets timeout (typing indicator, new message)
- Checkpoint saved on timeout and explicit end
- State restored on session resume if checkpoint exists
