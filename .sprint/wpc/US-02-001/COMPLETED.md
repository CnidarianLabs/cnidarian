# US-02-001: Database Schema

**Story**: As a developer, I want Drizzle schema for memories, sessions, checkpoints, so that agent state persists across restarts.

**Sprint**: 02 - Memory Service
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/memory/src/schema.ts` - Drizzle ORM schema
- `/packages/memory/src/db.ts` - Database connection factory
- `/packages/memory/drizzle.config.ts` - Migration configuration
- `/docker-compose.yml` - PostgreSQL + pgvector container

### Acceptance Criteria Met
- [x] `memories` table: id, agent_id, content, embedding, metadata, created_at
- [x] `sessions` table: id, agent_id, channel, started_at, ended_at
- [x] `checkpoints` table: id, session_id, state_json, created_at
- [x] pgvector extension enabled
- [x] HNSW index on embedding column

---

## Schema Definition

```typescript
// packages/memory/src/schema.ts
import { pgTable, uuid, text, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { vector } from 'pgvector/drizzle-orm';

export const memories = pgTable('memories', {
  id: uuid('id').primaryKey().defaultRandom(),
  agentId: text('agent_id').notNull(),
  content: text('content').notNull(),
  embedding: vector('embedding', { dimensions: 1536 }),
  tier: text('tier').default('short_term'), // short_term, episodic, semantic
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  embeddingIdx: index('memories_embedding_idx')
    .using('hnsw', table.embedding.op('vector_cosine_ops')),
  agentIdx: index('memories_agent_idx').on(table.agentId),
}));

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  agentId: text('agent_id').notNull(),
  channel: text('channel').notNull(),
  userId: text('user_id'),
  startedAt: timestamp('started_at').defaultNow(),
  endedAt: timestamp('ended_at'),
  metadata: jsonb('metadata'),
});

export const checkpoints = pgTable('checkpoints', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').references(() => sessions.id),
  stateJson: jsonb('state_json').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  sessionIdx: index('checkpoints_session_idx').on(table.sessionId),
}));
```

---

## Docker Setup

```yaml
# docker-compose.yml
services:
  postgres:
    image: pgvector/pgvector:pg16
    environment:
      POSTGRES_USER: cnidarian
      POSTGRES_PASSWORD: cnidarian
      POSTGRES_DB: cnidarian
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

---

## Test Results

```
✓ tests/schema.test.ts (5 tests)
  ✓ memories table has correct columns
  ✓ sessions table has correct columns
  ✓ checkpoints table has correct columns
  ✓ HNSW index configured correctly
  ✓ foreign key references work
```

---

## Notes

- Using pgvector for vector similarity operations
- HNSW index for fast approximate nearest neighbor search
- 1536 dimensions matches OpenAI/Ollama embedding models
- Tier field enables memory promotion workflow
