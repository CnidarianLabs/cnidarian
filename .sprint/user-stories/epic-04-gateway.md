# Epic 04: Gateway Integration

**Goal**: Connect OpenClaw channels to LangGraph orchestrator.

---

## User Stories

### US-04-001: OpenClaw Bridge
**As a** developer
**I want** incoming messages routed to orchestrator
**So that** all channels use the same processing

**Acceptance Criteria**:
- [ ] `createBridge(openclaw, orchestrator)` connects systems
- [ ] Messages from all channels normalized
- [ ] Responses sent back to originating channel
- [ ] Bridge handles reconnection gracefully

**Test Cases**:
```typescript
it('bridges telegram message to orchestrator', async () => {
  const bridge = createBridge(mockOpenclaw, mockOrchestrator);

  mockOpenclaw.emit('message', {
    channel: 'telegram',
    userId: 'user-1',
    text: 'Hello',
  });

  expect(mockOrchestrator.invoke).toHaveBeenCalledWith({
    channel: 'telegram',
    userId: 'user-1',
    message: 'Hello',
  });
});
```

---

### US-04-002: Session Lifecycle
**As an** agent
**I want** sessions managed across reconnections
**So that** context persists

**Acceptance Criteria**:
- [ ] Session created on first message
- [ ] Session restored from checkpoint on reconnect
- [ ] Session ended after inactivity timeout
- [ ] Memory flushed to long-term on session end

**Test Cases**:
```typescript
it('restores session on reconnect', async () => {
  const bridge = createBridge(openclaw, orchestrator);

  // First connection
  await bridge.handleMessage({ userId: 'user-1', text: 'Remember I like pizza' });

  // Simulate disconnect and reconnect
  await bridge.handleDisconnect('user-1');
  await bridge.handleConnect('user-1');

  // New message should have context
  const state = await orchestrator.getState('user-1');
  expect(state.memories).toContainEqual(
    expect.objectContaining({ content: expect.stringContaining('pizza') })
  );
});
```

---

### US-04-003: Channel Adapters
**As a** developer
**I want** channel-specific formatting
**So that** responses look native on each platform

**Acceptance Criteria**:
- [ ] Telegram adapter: Markdown, inline keyboards
- [ ] Discord adapter: Embeds, reactions, threads
- [ ] WhatsApp adapter: Limited formatting
- [ ] API adapter: Raw JSON

**Test Cases**:
```typescript
it('formats discord response with embed', async () => {
  const adapter = new DiscordAdapter();
  const response = adapter.format({
    text: 'Here are the results',
    data: { items: ['a', 'b', 'c'] },
  });

  expect(response.embeds).toHaveLength(1);
  expect(response.embeds[0].fields).toHaveLength(3);
});
```

---

### US-04-004: Rate Limiting
**As a** platform admin
**I want** per-user rate limiting
**So that** no one can abuse the system

**Acceptance Criteria**:
- [ ] Rate limit per user (e.g., 10 messages/minute)
- [ ] Rate limit per channel (e.g., 100 messages/minute)
- [ ] Graceful response when limited
- [ ] Configurable limits

**Test Cases**:
```typescript
it('rate limits excessive messages', async () => {
  const bridge = createBridge(openclaw, orchestrator, { rateLimit: 5 });

  for (let i = 0; i < 10; i++) {
    await bridge.handleMessage({ userId: 'user-1', text: `Message ${i}` });
  }

  expect(orchestrator.invoke).toHaveBeenCalledTimes(5);
});
```

---

### US-04-005: Error Handling
**As a** user
**I want** helpful error messages
**So that** I know what went wrong

**Acceptance Criteria**:
- [ ] Orchestrator errors caught and formatted
- [ ] User sees friendly message, not stack trace
- [ ] Errors logged with context
- [ ] Retry logic for transient failures

**Test Cases**:
```typescript
it('handles orchestrator timeout', async () => {
  mockOrchestrator.invoke.mockRejectedValue(new Error('Timeout'));

  const response = await bridge.handleMessage({
    userId: 'user-1',
    text: 'Hello',
  });

  expect(response.text).toContain("I'm having trouble right now");
  expect(response.text).not.toContain('Timeout');
});
```

---

## Dependencies

- Epic 01 (Foundation)
- Epic 03 (Orchestrator)

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-04-001 | 5 | Core bridge logic |
| US-04-002 | 5 | Session management |
| US-04-003 | 5 | 4 adapters |
| US-04-004 | 3 | Rate limiting |
| US-04-005 | 3 | Error handling |
| **Total** | **21** | |

---

## Sprint Assignment

**Sprint 04**: All stories in this epic
