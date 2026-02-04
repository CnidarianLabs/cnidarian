# US-03-007: Checkpoint Integration

**Story**: As an orchestrator, I want automatic checkpointing after each turn, so that state survives restarts.

**Sprint**: 04 - Gateway Integration
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Modified
- `/packages/gateway/src/session.ts` - Checkpoint save/restore methods
- `/packages/gateway/src/types.ts` - MemoryClient interface

### Acceptance Criteria Met
- [x] Checkpoint saved after each graph completion
- [x] Checkpoint loaded on session resume
- [x] Checkpoint includes full state (messages, memories)
- [x] Old checkpoints pruned via retention config

---

## MemoryClient Interface

```typescript
// packages/gateway/src/types.ts
export interface MemoryClient {
  startSession(
    agentId: string,
    channel: Channel,
    userId?: string
  ): Promise<{ id: string }>;

  endSession(sessionId: string): Promise<void>;

  getSession(id: string): Promise<SessionInfo | null>;

  saveCheckpoint(
    sessionId: string,
    state: Record<string, unknown>
  ): Promise<{ id: string }>;

  loadCheckpoint(
    sessionId: string
  ): Promise<{ stateJson: Record<string, unknown> } | null>;

  pruneCheckpoints(sessionId: string, keepCount: number): Promise<number>;
}
```

---

## Checkpoint Implementation

```typescript
// packages/gateway/src/session.ts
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
```

---

## Bridge Integration

```typescript
// packages/gateway/src/bridge.ts
async handleMessage(msg: IncomingMessage): Promise<OutgoingResponse> {
  // ... handle message ...

  // Save checkpoint after each turn
  await this.saveCheckpoint(session);
  this.emit('checkpoint:save', session.id);

  // ... return response ...
}

private async saveCheckpoint(session: SessionInfo): Promise<void> {
  try {
    await this.sessionManager.saveCheckpoint(session.channel, session.userId);
    this.emit('checkpoint:save', session.id);
  } catch (error) {
    console.error('Failed to save checkpoint:', error);
  }
}
```

---

## Test Coverage

Tests are integrated into session.test.ts and bridge.test.ts:

```
✓ with memory client - calls memory client on session start
✓ with memory client - saves checkpoint on session end
✓ restores session on reconnect (implicit via getOrCreateSession)
✓ emits checkpoint:save event
```

---

## Notes

- Checkpoints save full SessionState (messages + metadata)
- Restoration happens automatically on session creation
- Retention limits prevent unbounded checkpoint growth
- Errors during checkpoint ops are logged but don't crash
- Event emitted for monitoring/debugging
