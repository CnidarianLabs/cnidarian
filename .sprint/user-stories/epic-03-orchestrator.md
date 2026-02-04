# Epic 03: LangGraph Orchestrator

**Goal**: State machine workflows for agent coordination with checkpointing.

---

## User Stories

### US-03-001: Base Agent Graph
**As a** developer
**I want** a reusable base graph for all agents
**So that** I don't duplicate orchestration logic

**Acceptance Criteria**:
- [ ] `createBaseGraph(config)` function
- [ ] Typed state schema with messages, memory, tools
- [ ] Entry node routes to appropriate handler
- [ ] Exit node formats response

**Test Cases**:
```typescript
it('creates graph with initial state', () => {
  const graph = createBaseGraph({ agentId: 'test' });
  expect(graph.nodes).toContain('entry');
  expect(graph.nodes).toContain('exit');
});
```

---

### US-03-002: Tool Execution Node
**As an** agent
**I want** a node that executes tools
**So that** I can take actions in the world

**Acceptance Criteria**:
- [ ] `toolNode` handles tool calls from LLM
- [ ] Executes registered tools with arguments
- [ ] Returns tool results to state
- [ ] Handles tool errors gracefully

**Test Cases**:
```typescript
it('executes calculator tool', async () => {
  const state = { toolCalls: [{ name: 'calculator', args: { expr: '2+2' } }] };
  const result = await toolNode(state);
  expect(result.toolResults[0]).toBe(4);
});

it('handles tool error', async () => {
  const state = { toolCalls: [{ name: 'unknown', args: {} }] };
  const result = await toolNode(state);
  expect(result.toolResults[0].error).toBeDefined();
});
```

---

### US-03-003: Memory Retrieval Node
**As an** agent
**I want** a node that retrieves relevant memories
**So that** I have context for responses

**Acceptance Criteria**:
- [ ] `memoryNode` queries memory service
- [ ] Injects relevant memories into state
- [ ] Configurable retrieval count
- [ ] Respects memory tiers

**Test Cases**:
```typescript
it('retrieves relevant memories', async () => {
  await memoryClient.store({ agentId: 'test', content: 'User likes pizza' });

  const state = { agentId: 'test', query: 'What food does user like?' };
  const result = await memoryNode(state);

  expect(result.memories[0].content).toContain('pizza');
});
```

---

### US-03-004: LLM Generation Node
**As an** agent
**I want** a node that calls the LLM
**So that** I can generate responses

**Acceptance Criteria**:
- [ ] `llmNode` calls configured model (Ollama or cloud)
- [ ] Formats messages with system prompt, memories, history
- [ ] Supports streaming responses
- [ ] Handles model errors

**Test Cases**:
```typescript
it('generates response', async () => {
  const state = {
    messages: [{ role: 'user', content: 'Hello' }],
    systemPrompt: 'You are a helpful assistant',
  };
  const result = await llmNode(state);
  expect(result.response).toBeDefined();
});
```

---

### US-03-005: Human-in-the-Loop
**As a** user
**I want** the agent to pause for approval on sensitive actions
**So that** I maintain control

**Acceptance Criteria**:
- [ ] `interrupt_before` configured for sensitive tools
- [ ] User can approve, deny, or modify action
- [ ] Denied actions logged
- [ ] Timeout defaults to deny

**Test Cases**:
```typescript
it('pauses for approval on file delete', async () => {
  const graph = createBaseGraph({
    interruptBefore: ['file_delete'],
  });

  const state = { toolCalls: [{ name: 'file_delete', args: { path: '/test' } }] };
  const result = await graph.invoke(state);

  expect(result.interrupted).toBe(true);
  expect(result.pendingApproval.tool).toBe('file_delete');
});
```

---

### US-03-006: Persona Graphs
**As a** user
**I want** specialized graphs for each agent persona
**So that** each agent has distinct behavior

**Acceptance Criteria**:
- [ ] Graph factory for each persona (ARCHITECT, AXIOM, etc.)
- [ ] Persona-specific system prompts
- [ ] Persona-specific tool sets
- [ ] Delegation between personas works

**Test Cases**:
```typescript
it('creates ARCHITECT persona graph', () => {
  const graph = createPersonaGraph('ARCHITECT');
  expect(graph.config.systemPrompt).toContain('first-principles');
});

it('delegates to AXIOM', async () => {
  const architectGraph = createPersonaGraph('ARCHITECT');
  const state = { message: 'Help me think through this problem' };
  const result = await architectGraph.invoke(state);
  expect(result.delegatedTo).toBe('AXIOM');
});
```

---

### US-03-007: Checkpoint Integration
**As an** orchestrator
**I want** automatic checkpointing after each turn
**So that** state survives restarts

**Acceptance Criteria**:
- [ ] Checkpoint saved after each graph completion
- [ ] Checkpoint loaded on session resume
- [ ] Checkpoint includes full state (messages, memories, tool results)
- [ ] Old checkpoints pruned

**Test Cases**:
```typescript
it('persists state across restarts', async () => {
  const graph = createBaseGraph({ checkpointer: memoryCheckpointer });

  // First turn
  await graph.invoke({ sessionId: 'sess-1', message: 'Hello' });

  // Simulate restart
  const newGraph = createBaseGraph({ checkpointer: memoryCheckpointer });
  const state = await newGraph.getState('sess-1');

  expect(state.messages).toHaveLength(2); // user + assistant
});
```

---

## Dependencies

- Epic 01 (Foundation) must be complete
- Epic 02 (Memory) for US-03-003, US-03-007

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-03-001 | 5 | Core architecture |
| US-03-002 | 3 | Tool execution |
| US-03-003 | 3 | Memory integration |
| US-03-004 | 5 | LLM abstraction |
| US-03-005 | 5 | Human-in-the-loop |
| US-03-006 | 8 | 13 personas |
| US-03-007 | 3 | Checkpoint wiring |
| **Total** | **32** | |

---

## Sprint Assignment

**Sprint 03**: US-03-001, US-03-002, US-03-004
**Sprint 04**: US-03-003, US-03-005, US-03-006, US-03-007
