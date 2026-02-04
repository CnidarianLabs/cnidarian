# Data Flow

This document describes how messages flow through Cnidarian.

## Message Lifecycle

```
User Message (Telegram/Discord/WhatsApp/Web)
            │
            ▼
    ┌───────────────┐
    │    Gateway    │  1. Receive message from channel
    │    Adapter    │  2. Parse to common format
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │   Gateway     │  3. Look up user session
    │    Bridge     │  4. Create if needed
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │ Orchestrator  │  5. Load checkpoint (if exists)
    │    Graph      │  6. Add message to state
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │   Memory      │  7. Search relevant memories
    │   Retrieval   │  8. Add to context
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │     LLM       │  9. Generate response
    │   Provider    │  10. May request tool calls
    └───────┬───────┘
            │
      ┌─────┴─────┐
      │           │
      ▼           ▼
┌──────────┐ ┌──────────┐
│  Tools   │ │ Response │  11. Execute tools (if any)
│ Execute  │ │ Complete │  12. Or return response
└────┬─────┘ └────┬─────┘
      │           │
      └─────┬─────┘
            │
            ▼
    ┌───────────────┐
    │  Checkpoint   │  13. Save state
    │    Save       │  14. Store memories
    └───────┬───────┘
            │
            ▼
    ┌───────────────┐
    │    Gateway    │  15. Format for channel
    │    Adapter    │  16. Send response
    └───────────────┘
            │
            ▼
    User Response
```

## State Management

### Agent State

```typescript
interface AgentState {
  messages: Message[];
  context: {
    memories: Memory[];
    session: Session;
    user: User;
  };
  toolCalls: ToolCall[];
  response: string | null;
}
```

### Checkpointing

State is checkpointed:
- After every LLM response
- Before and after tool execution
- On session end

### Memory Storage

```typescript
// Short-term: Last N messages
await memory.store(agentId, message, { tier: 'short_term' });

// Episodic: Session summaries
await memory.store(agentId, summary, { tier: 'episodic' });

// Semantic: Extracted knowledge
await memory.store(agentId, fact, { tier: 'semantic' });
```

## Error Handling

```
Error Occurs
     │
     ▼
┌─────────────┐
│  Classify   │──▶ Transient? ──▶ Retry (exponential backoff)
│   Error     │
└─────────────┘
     │
     ▼ (Permanent)
┌─────────────┐
│   Log &     │
│   Alert     │
└─────────────┘
     │
     ▼
┌─────────────┐
│  Graceful   │──▶ "Sorry, I encountered an error..."
│  Response   │
└─────────────┘
```
