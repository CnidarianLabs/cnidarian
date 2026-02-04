# US-06-002: Agent CRUD Endpoints

**Story**: As a developer, I want REST endpoints for agent management, so that I can create and configure agents programmatically.

**Sprint**: 06 - API Foundation
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/api/src/routes/agents.ts` - Agent CRUD routes
- `/packages/api/src/stores/memory.ts` - In-memory store for testing
- `/packages/api/tests/agents.test.ts` - 25 comprehensive tests
- `/packages/memory/src/schema.ts` - Updated with agents table

### Schema Changes
Added to `/packages/memory/src/schema.ts`:
- `agentStatusEnum` - Enum for agent status (active, idle, error, disabled)
- `agents` table - Full agent configuration storage

### Acceptance Criteria Met
- [x] `POST /api/agents` - Create agent with validation
- [x] `GET /api/agents` - List all agents (with pagination)
- [x] `GET /api/agents/:id` - Get agent details
- [x] `PATCH /api/agents/:id` - Update agent configuration
- [x] `DELETE /api/agents/:id` - Soft delete agent (sets deletedAt)
- [x] Zod schema validation on all inputs
- [x] Proper error responses (400, 404, 500)

---

## Implementation

### Database Schema

```typescript
export const agents = pgTable('agents', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  persona: text('persona'),
  model: text('model').default('qwen2.5:72b'),
  systemPrompt: text('system_prompt'),
  tools: jsonb('tools').$type<string[]>().default([]),
  status: agentStatusEnum('status').notNull().default('idle'),
  ownerId: text('owner_id'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  deletedAt: timestamp('deleted_at'), // Soft delete
});
```

### API Contracts

```typescript
// POST /api/agents
CreateAgentRequest: { name, persona?, model?, systemPrompt?, tools? }
// Returns: AgentResponse with id, status='idle', timestamps

// GET /api/agents
// Query: page, pageSize
// Returns: { agents[], total, page, pageSize }

// GET /api/agents/:id
// Returns: AgentResponse or 404

// PATCH /api/agents/:id
UpdateAgentRequest: { name?, persona?, model?, systemPrompt?, tools?, status? }
// Returns: Updated AgentResponse

// DELETE /api/agents/:id
// Returns: 204 No Content (soft delete)
```

### AgentStore Interface

```typescript
interface AgentStore {
  create(data: CreateAgentRequest, ownerId?: string): Promise<Agent>;
  findById(id: string): Promise<Agent | null>;
  findAll(options?: { page?: number; pageSize?: number }): Promise<{ agents: Agent[]; total: number }>;
  update(id: string, data: UpdateAgentRequest): Promise<Agent | null>;
  softDelete(id: string): Promise<boolean>;
}
```

---

## Test Results

```
✓ tests/agents.test.ts (25 tests) 60ms
  ✓ POST /api/agents (7 tests)
    ✓ creates agent with valid data
    ✓ creates agent with default model
    ✓ returns 400 for missing name
    ✓ returns 400 for empty name
    ✓ returns 400 for name exceeding max length
    ✓ accepts tools array
    ✓ accepts system prompt
  ✓ GET /api/agents (5 tests)
    ✓ returns paginated list of agents
    ✓ supports page parameter
    ✓ supports pageSize parameter
    ✓ excludes soft-deleted agents
    ✓ returns empty list when no agents
  ✓ GET /api/agents/:id (4 tests)
    ✓ returns agent by id
    ✓ returns 404 for non-existent id
    ✓ returns 404 for deleted agent
    ✓ returns 400 for invalid uuid
  ✓ PATCH /api/agents/:id (6 tests)
    ✓ updates agent name
    ✓ updates agent status
    ✓ updates multiple fields
    ✓ returns 404 for non-existent id
    ✓ returns 400 for invalid status
    ✓ updates updatedAt timestamp
  ✓ DELETE /api/agents/:id (3 tests)
    ✓ soft deletes agent and returns 204
    ✓ returns 404 for non-existent id
    ✓ returns 404 when deleting already deleted agent
```

---

## TDD Workflow

1. **RED**: Wrote 25 failing tests defining CRUD behavior
2. **GREEN**: Implemented routes and in-memory store
3. **REFACTOR**: Extracted AgentStore interface for testability

---

## Notes

- Uses in-memory store for testing, PostgreSQL for production
- Soft delete sets `deletedAt` timestamp, preserves data
- Zod schemas provide type-safe validation
- UUID validation on all ID parameters
