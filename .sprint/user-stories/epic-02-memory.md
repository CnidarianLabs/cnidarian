# Epic 02: Memory Service

**Goal**: PostgreSQL + pgvector memory storage with hybrid search.

---

## User Stories

### US-02-001: Database Schema
**As a** developer
**I want** Drizzle schema for memories, sessions, checkpoints
**So that** agent state persists across restarts

**Acceptance Criteria**:
- [ ] `memories` table: id, agent_id, content, embedding, metadata, created_at
- [ ] `sessions` table: id, agent_id, channel, started_at, ended_at
- [ ] `checkpoints` table: id, session_id, state_json, created_at
- [ ] pgvector extension enabled
- [ ] HNSW index on embedding column

**Test Cases**:
```typescript
it('creates tables on migrate', async () => {
  await migrate(db);
  const tables = await db.execute(sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`);
  expect(tables.map(t => t.tablename)).toContain('memories');
});
```

---

### US-02-002: Memory Storage
**As an** agent
**I want** to store memories with automatic embedding
**So that** I can retrieve them later by similarity

**Acceptance Criteria**:
- [ ] `store({ agentId, content, metadata? })` function
- [ ] Embedding generated automatically via Ollama
- [ ] Returns stored memory with id and embedding
- [ ] Handles empty content gracefully

**Test Cases**:
```typescript
it('stores memory with embedding', async () => {
  const memory = await client.store({
    agentId: 'test',
    content: 'The weather is sunny today',
  });
  expect(memory.id).toBeDefined();
  expect(memory.embedding).toHaveLength(1536);
});

it('rejects empty content', async () => {
  await expect(client.store({ agentId: 'test', content: '' }))
    .rejects.toThrow('Content cannot be empty');
});
```

---

### US-02-003: Similarity Search
**As an** agent
**I want** to search memories by semantic similarity
**So that** I can recall relevant context

**Acceptance Criteria**:
- [ ] `search({ agentId, query, limit?, threshold? })` function
- [ ] Returns memories sorted by similarity
- [ ] Respects agent_id filter
- [ ] Configurable limit and threshold

**Test Cases**:
```typescript
it('finds similar memories', async () => {
  await client.store({ agentId: 'test', content: 'Paris is the capital of France' });
  await client.store({ agentId: 'test', content: 'Dogs are loyal pets' });

  const results = await client.search({
    agentId: 'test',
    query: 'What is the capital of France?',
    limit: 1,
  });

  expect(results[0].content).toContain('Paris');
});
```

---

### US-02-004: Hybrid Search
**As an** agent
**I want** combined vector + keyword search
**So that** I get both semantic and exact matches

**Acceptance Criteria**:
- [ ] `hybridSearch({ agentId, query, keywords?, dateRange? })` function
- [ ] Combines vector similarity with keyword filtering
- [ ] Date range filter works
- [ ] Results ranked by combined score

**Test Cases**:
```typescript
it('filters by keyword', async () => {
  await client.store({ agentId: 'test', content: 'Meeting with Alice about project' });
  await client.store({ agentId: 'test', content: 'Meeting with Bob about budget' });

  const results = await client.hybridSearch({
    agentId: 'test',
    query: 'What meetings do I have?',
    keywords: ['Alice'],
  });

  expect(results).toHaveLength(1);
  expect(results[0].content).toContain('Alice');
});
```

---

### US-02-005: Memory Tiers
**As an** agent
**I want** short-term, episodic, and semantic memory tiers
**So that** recent context is prioritized appropriately

**Acceptance Criteria**:
- [ ] `tier` field on memories: 'short_term', 'episodic', 'semantic'
- [ ] Auto-promotion: short_term → episodic after session ends
- [ ] Manual promotion to semantic tier
- [ ] Search can filter by tier

**Test Cases**:
```typescript
it('promotes memories after session end', async () => {
  const memory = await client.store({ agentId: 'test', content: 'Test', tier: 'short_term' });
  await client.endSession('test');

  const updated = await client.getMemory(memory.id);
  expect(updated.tier).toBe('episodic');
});
```

---

### US-02-006: Checkpoint Management
**As an** orchestrator
**I want** to save and restore LangGraph state
**So that** conversations persist across restarts

**Acceptance Criteria**:
- [ ] `saveCheckpoint({ sessionId, state })` function
- [ ] `loadCheckpoint(sessionId)` returns latest state
- [ ] Checkpoints pruned after configurable retention
- [ ] Works with LangGraph StateGraph

**Test Cases**:
```typescript
it('saves and restores checkpoint', async () => {
  const state = { messages: [{ role: 'user', content: 'Hello' }] };
  await client.saveCheckpoint({ sessionId: 'sess-1', state });

  const restored = await client.loadCheckpoint('sess-1');
  expect(restored.messages).toHaveLength(1);
});
```

---

## Dependencies

- Epic 01 (Foundation) must be complete

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-02-001 | 3 | Schema design, pgvector setup |
| US-02-002 | 3 | Embedding integration |
| US-02-003 | 3 | Vector search implementation |
| US-02-004 | 5 | Hybrid search is complex |
| US-02-005 | 3 | Tier logic |
| US-02-006 | 3 | Checkpoint serialization |
| **Total** | **20** | |

---

## Sprint Assignment

**Sprint 02**: US-02-001, US-02-002, US-02-003
**Sprint 03**: US-02-004, US-02-005, US-02-006
