# US-03-001: Base Agent Graph

**Story**: As a developer, I want a reusable base graph for all agents, so that I don't duplicate orchestration logic.

**Sprint**: 03 - LangGraph Orchestrator
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/orchestrator/src/graph/state.ts` - AgentState type definition
- `/packages/orchestrator/src/graph/base.ts` - createBaseGraph(), createSimpleGraph()
- `/packages/orchestrator/tests/state.test.ts` - State schema tests
- `/packages/orchestrator/tests/graph.test.ts` - Graph execution tests

### Acceptance Criteria Met
- [x] `createBaseGraph(config)` function
- [x] Typed state schema with messages, memory, tools
- [x] Entry node routes to appropriate handler
- [x] Exit node formats response

---

## State Schema

```typescript
// packages/orchestrator/src/graph/state.ts
export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  name?: string;
  toolCallId?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface ToolResult {
  toolCallId: string;
  output: unknown;
  error?: string;
}

export interface AgentState {
  agentId: string;
  sessionId: string;
  messages: Message[];
  memories: string[];
  toolCalls: ToolCall[];
  toolResults: ToolResult[];
  response?: string;
  shouldEnd: boolean;
  error?: string;
}

export const createInitialState = (
  agentId: string,
  sessionId: string
): AgentState => ({
  agentId,
  sessionId,
  messages: [],
  memories: [],
  toolCalls: [],
  toolResults: [],
  shouldEnd: false,
});
```

---

## Graph Factory

```typescript
// packages/orchestrator/src/graph/base.ts
export interface GraphConfig {
  agentId: string;
  llmProvider: LLMProvider;
  toolRegistry?: ToolRegistry;
  memoryClient?: MemoryClient;
  systemPrompt?: string;
}

export function createBaseGraph(config: GraphConfig) {
  return {
    nodes: ['entry', 'llm', 'tools', 'exit'],

    async invoke(input: Partial<AgentState>): Promise<AgentState> {
      let state = { ...createInitialState(config.agentId, input.sessionId ?? 'default'), ...input };

      // Entry -> LLM -> Tools (loop) -> Exit
      state = await entryNode(state, config);

      while (!state.shouldEnd) {
        state = await llmNode(state, config);

        if (state.toolCalls.length > 0) {
          state = await toolsNode(state, config);
        } else {
          break;
        }
      }

      state = await exitNode(state, config);
      return state;
    },
  };
}

export function createSimpleGraph(llmProvider: LLMProvider) {
  return createBaseGraph({
    agentId: 'simple',
    llmProvider,
  });
}
```

---

## Test Results

```
✓ tests/state.test.ts (9 tests)
  ✓ creates initial state with defaults
  ✓ validates required fields
  ✓ handles message accumulation
  ✓ zod schema validates correctly

✓ tests/graph.test.ts (14 tests)
  ✓ creates graph with initial state
  ✓ invokes with user message
  ✓ accumulates messages across turns
  ✓ handles tool execution loop
  ✓ exits when no tool calls
```

---

## Notes

- LangGraph-style state machine pattern
- Nodes are pure functions that transform state
- Tool loop continues until LLM stops requesting tools
- State is immutable - each node returns new state
