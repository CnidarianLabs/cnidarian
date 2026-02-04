# Sprint 06: API Foundation

**Duration**: Week 6
**Goal**: Build Express API server and Dashboard shell for the Cnidarian web application

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 13 |
| Completed | 13 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### API Package (Epic 06) - COMPLETE

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-06-001 | Express Server Setup | 2 | 12 | **DONE** |
| US-06-002 | Agent CRUD Endpoints | 5 | 25 | **DONE** |
| US-06-003 | Message Endpoint | 3 | 10 | **DONE** |
| **Subtotal** | | **10** | **47** | **COMPLETE** |

### Dashboard (Epic 10) - COMPLETE

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-10-001 | Dashboard Shell and Navigation | 3 | N/A | **DONE** |
| **Subtotal** | | **3** | | **COMPLETE** |

---

## Definition of Done

### API Package ✓
- [x] All acceptance criteria met
- [x] Tests written and passing (47 tests via TDD)
- [x] Express server with health check, CORS, logging
- [x] Agent CRUD endpoints with Zod validation
- [x] Message endpoint integrated with orchestrator
- [x] Package builds without errors
- [x] Documentation updated (WPC entries created)

### Dashboard Shell ✓
- [x] Next.js App Router setup
- [x] Responsive sidebar navigation
- [x] Dark/light theme toggle
- [x] Loading states (placeholder pages)
- [x] Package builds without errors

---

## Technical Architecture

### API Package (@cnidarian/api)
```
packages/api/
├── src/
│   ├── index.ts           # Public exports
│   ├── server.ts          # Express app factory
│   ├── routes/
│   │   ├── health.ts      # Health check
│   │   ├── agents.ts      # Agent CRUD
│   │   └── messages.ts    # Message handling
│   ├── middleware/
│   │   ├── cors.ts        # CORS configuration
│   │   ├── logging.ts     # Request logging
│   │   ├── validation.ts  # Zod validation
│   │   └── error.ts       # Error handling
│   └── types.ts           # TypeScript interfaces
├── tests/
│   ├── health.test.ts     # Health endpoint tests
│   ├── agents.test.ts     # Agent CRUD tests
│   └── messages.test.ts   # Message tests
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

### Web App (apps/web)
```
apps/web/
├── src/
│   ├── app/
│   │   ├── layout.tsx     # Root layout with sidebar
│   │   ├── page.tsx       # Dashboard home
│   │   └── providers.tsx  # Theme, query providers
│   ├── components/
│   │   ├── ui/            # shadcn/ui components
│   │   └── layout/        # Sidebar, header
│   └── lib/
│       └── utils.ts       # Utility functions
├── package.json
├── tailwind.config.ts
└── next.config.js
```

---

## Dependencies

### API Package
```bash
pnpm add express cors helmet
pnpm add -D @types/express @types/cors supertest @types/supertest
```

### Web App
```bash
pnpm add next react react-dom
pnpm add -D @types/react @types/react-dom tailwindcss postcss autoprefixer
```

---

## Database Schema Changes

### New Tables
```typescript
// packages/memory/src/schema.ts

export const agentStatusEnum = pgEnum('agent_status', [
  'active',
  'idle',
  'error',
  'disabled',
]);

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

---

## TDD Workflow

For each story:

1. **RED**: Write failing tests that define expected behavior
2. **GREEN**: Write minimal code to make tests pass
3. **REFACTOR**: Clean up while keeping tests green
4. **DOCUMENT**: Create WPA entry during work, WPC on completion

---

## Blockers

*None identified yet*

---

## Notes

- API uses in-memory store for testing, PostgreSQL for production
- Dashboard uses mock API responses initially
- Authentication deferred to Sprint 07 (JWT middleware)
- WebSocket streaming deferred to Sprint 08
