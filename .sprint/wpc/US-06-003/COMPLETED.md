# US-06-003: Message Endpoint

**Story**: As a developer, I want to send messages to agents via API, so that I can integrate agents into other systems.

**Sprint**: 06 - API Foundation
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/api/src/routes/messages.ts` - Message route handler
- `/packages/api/src/providers/orchestrator.ts` - Orchestrator provider interface
- `/packages/api/tests/messages.test.ts` - 10 comprehensive tests

### Acceptance Criteria Met
- [x] `POST /api/agents/:id/message` - Send message to agent
- [x] Request body: `{ text: string, sessionId?: string, metadata?: object }`
- [x] Response: `{ response: string, sessionId: string, toolsUsed: string[] }`
- [x] Creates new session if sessionId not provided
- [x] Returns 404 if agent doesn't exist
- [x] Integrates with orchestrator package

---

## Implementation

### API Contract

```typescript
// POST /api/agents/:id/message
interface SendMessageRequest {
  text: string;           // Required, min 1 char
  sessionId?: string;     // Optional UUID
  metadata?: Record<string, unknown>;
}

interface SendMessageResponse {
  response: string;
  sessionId: string;
  toolsUsed: string[];
  tokensUsed?: {
    input: number;
    output: number;
  };
}
```

### OrchestratorProvider Interface

```typescript
interface OrchestratorProvider {
  sendMessage(
    agent: Agent,
    request: SendMessageRequest
  ): Promise<SendMessageResponse>;
}
```

### Mock Provider (for testing)

```typescript
// Simulates LLM responses with:
// - Echo of input message
// - Tool usage for 'calculate' or 'time' queries
// - Session ID generation if not provided
```

### Real Provider (for production)

```typescript
// Uses @cnidarian/orchestrator:
// - createSimpleGraph with LLM provider
// - Processes messages through graph
// - Returns final assistant response
```

---

## Test Results

```
✓ tests/messages.test.ts (10 tests) 31ms
  ✓ POST /api/agents/:id/message (10 tests)
    ✓ sends message and returns response
    ✓ creates new session if not provided
    ✓ uses existing session if provided
    ✓ returns tools used in response
    ✓ returns 404 for non-existent agent
    ✓ returns 400 for empty text
    ✓ returns 400 for missing text
    ✓ returns 400 for invalid session id format
    ✓ accepts metadata in request
    ✓ returns 404 for deleted agent
```

---

## TDD Workflow

1. **RED**: Wrote 10 failing tests defining message behavior
2. **GREEN**: Implemented route and mock orchestrator provider
3. **REFACTOR**: Extracted OrchestratorProvider interface

---

## Integration Points

### With Orchestrator Package
```typescript
import { createSimpleGraph, MockLLMProvider } from '@cnidarian/orchestrator';

const graph = createSimpleGraph({
  llmProvider: new MockLLMProvider(),
  systemPrompt: agent.systemPrompt,
});

const result = await graph.invoke({
  sessionId,
  messages: [{ role: 'user', content: text }],
});
```

---

## Notes

- Mock provider enables testing without LLM
- Real provider dynamically imports orchestrator
- Session persistence planned for future sprint
- Tool usage tracked and returned in response
