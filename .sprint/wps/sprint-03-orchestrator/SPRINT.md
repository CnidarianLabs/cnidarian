# Sprint 03: LangGraph Orchestrator

**Duration**: Week 3
**Goal**: State machine workflows for agent coordination with LLM integration

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 16 |
| Completed | 16 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-03-001 | Base Agent Graph | 5 | **DONE** |
| US-03-002 | Tool Execution Node | 3 | **DONE** |
| US-03-004 | LLM Generation Node | 5 | **DONE** |
| US-02-004 | Hybrid Search (verify) | 0 | **DONE** (Sprint 02) |
| US-02-005 | Memory Tiers (verify) | 0 | **DONE** (Sprint 02) |
| US-02-006 | Checkpoint Management (verify) | 0 | **DONE** (Sprint 02) |

Note: Memory stories US-02-004, 005, 006 were implemented in Sprint 02 and need verification only.

---

## Definition of Done

- [x] All acceptance criteria met
- [x] Tests written and passing (70 tests)
- [x] LangGraph-style graph execution working
- [x] Mock and Ollama LLM providers implemented
- [x] Build passing with TypeScript strict mode

---

## Test Coverage

| File | Tests | Purpose |
|------|-------|---------|
| `state.test.ts` | 9 | State schema, reducers, validation |
| `tools.test.ts` | 21 | Tool registry, execution, built-ins |
| `nodes.test.ts` | 26 | Entry, tools, LLM, memory, exit nodes |
| `graph.test.ts` | 14 | Base graph, invoke, tool loops |
| **Total** | **70** | **100% Pass** |

---

## Deliverables

### @cnidarian/orchestrator package
- `src/graph/state.ts` - AgentState type and reducers
- `src/graph/base.ts` - createBaseGraph(), createSimpleGraph()
- `src/nodes/entry.ts` - Entry routing node
- `src/nodes/tools.ts` - Tool execution with interrupt support
- `src/nodes/llm.ts` - MockLLMProvider, OllamaLLMProvider
- `src/nodes/memory.ts` - Memory retrieval integration
- `src/nodes/exit.ts` - Response formatting
- `src/tools/registry.ts` - ToolRegistry with built-ins

---

## Technical Notes

### Dependencies
```bash
pnpm add @langchain/langgraph @langchain/core @langchain/community zod
```

### Architecture
```
packages/orchestrator/
├── src/
│   ├── index.ts           # Public exports
│   ├── graph/
│   │   ├── base.ts        # createBaseGraph()
│   │   └── state.ts       # AgentState type
│   ├── nodes/
│   │   ├── entry.ts       # Entry routing node
│   │   ├── tools.ts       # Tool execution node
│   │   ├── llm.ts         # LLM generation node
│   │   └── exit.ts        # Response formatting
│   └── tools/
│       └── registry.ts    # Tool registration
├── tests/
│   ├── graph.test.ts
│   ├── nodes.test.ts
│   └── tools.test.ts
└── package.json
```

### LangGraph State Schema
```typescript
interface AgentState {
  agentId: string;
  sessionId: string;
  messages: Message[];
  memories: Memory[];
  toolCalls: ToolCall[];
  toolResults: ToolResult[];
  response?: string;
}
```

---

## Blockers

*None identified*

---

## Retrospective

### What went well?
- Clean separation between nodes allows independent testing
- MockLLMProvider makes unit tests fast and deterministic
- Tool registry pattern enables easy extension
- All 70 tests pass without external dependencies

### What could improve?
- Full LangGraph integration (currently using simplified impl)
- Streaming responses not yet implemented
- Need integration tests with real Ollama

### Action items for next sprint?
- Add persona-specific graphs (US-03-006)
- Implement human-in-the-loop approval flow (US-03-005)
- Connect to Gateway for message handling
