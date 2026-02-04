# Sprint 06 Stories

## US-06-001: Express Server Setup (2 pts)

**As a** developer
**I want** an Express server with TypeScript
**So that** external clients can interact with Cnidarian

### Acceptance Criteria

- [ ] Express server with TypeScript configuration
- [ ] Health check endpoint (`GET /health`) returning `{ status: 'ok' }`
- [ ] CORS configured for allowed origins (configurable)
- [ ] Request logging with structured logs (method, path, status, duration)
- [ ] Error handling middleware with consistent error format
- [ ] Graceful shutdown handling

### Technical Details

```typescript
// App factory for testability
export function createApp(config?: AppConfig): Express;

// Server startup
export function startServer(app: Express, port?: number): Promise<Server>;
```

### Test Cases

```typescript
describe('Health endpoint', () => {
  it('returns 200 with status ok');
  it('includes server timestamp');
});

describe('CORS', () => {
  it('allows configured origins');
  it('rejects non-allowed origins');
});

describe('Request logging', () => {
  it('logs request method and path');
  it('logs response status and duration');
});

describe('Error handling', () => {
  it('returns consistent error format');
  it('hides stack traces in production');
});
```

---

## US-06-002: Agent CRUD Endpoints (5 pts)

**As a** developer
**I want** REST endpoints for agent management
**So that** I can create and configure agents programmatically

### Acceptance Criteria

- [ ] `POST /api/agents` - Create agent with validation
- [ ] `GET /api/agents` - List all agents (with pagination)
- [ ] `GET /api/agents/:id` - Get agent details
- [ ] `PATCH /api/agents/:id` - Update agent configuration
- [ ] `DELETE /api/agents/:id` - Soft delete agent (sets deletedAt)
- [ ] Zod schema validation on all inputs
- [ ] Proper error responses (400, 404, 500)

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
  deletedAt: timestamp('deleted_at'),
});
```

### API Contracts

```typescript
// POST /api/agents
interface CreateAgentRequest {
  name: string;
  persona?: string;
  model?: string;
  systemPrompt?: string;
  tools?: string[];
}

interface CreateAgentResponse {
  id: string;
  name: string;
  persona: string | null;
  model: string;
  status: 'idle';
  createdAt: string;
}

// GET /api/agents
interface ListAgentsResponse {
  agents: Agent[];
  total: number;
  page: number;
  pageSize: number;
}

// GET /api/agents/:id
interface GetAgentResponse extends Agent {}

// PATCH /api/agents/:id
interface UpdateAgentRequest {
  name?: string;
  persona?: string;
  model?: string;
  systemPrompt?: string;
  tools?: string[];
  status?: 'active' | 'idle' | 'disabled';
}

// DELETE /api/agents/:id
// Returns 204 No Content
```

### Test Cases

```typescript
describe('POST /api/agents', () => {
  it('creates agent with valid data');
  it('returns 400 for missing name');
  it('returns 400 for invalid persona');
  it('sets default model and status');
});

describe('GET /api/agents', () => {
  it('returns paginated list');
  it('excludes soft-deleted agents');
  it('supports page and pageSize params');
});

describe('GET /api/agents/:id', () => {
  it('returns agent by id');
  it('returns 404 for non-existent id');
  it('returns 404 for deleted agent');
});

describe('PATCH /api/agents/:id', () => {
  it('updates allowed fields');
  it('returns 404 for non-existent id');
  it('returns 400 for invalid status');
  it('updates updatedAt timestamp');
});

describe('DELETE /api/agents/:id', () => {
  it('soft deletes agent');
  it('returns 204 on success');
  it('returns 404 for non-existent id');
});
```

---

## US-06-003: Message Endpoint (3 pts)

**As a** developer
**I want** to send messages to agents via API
**So that** I can integrate agents into other systems

### Acceptance Criteria

- [ ] `POST /api/agents/:id/message` - Send message to agent
- [ ] Request body: `{ text: string, sessionId?: string, metadata?: object }`
- [ ] Response: `{ response: string, sessionId: string, toolsUsed: string[] }`
- [ ] Creates new session if sessionId not provided
- [ ] Returns 404 if agent doesn't exist
- [ ] Integrates with orchestrator package

### API Contract

```typescript
// POST /api/agents/:id/message
interface SendMessageRequest {
  text: string;
  sessionId?: string;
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

### Test Cases

```typescript
describe('POST /api/agents/:id/message', () => {
  it('sends message and returns response');
  it('creates new session if not provided');
  it('uses existing session if provided');
  it('returns tools used in response');
  it('returns 404 for non-existent agent');
  it('returns 400 for empty text');
});
```

---

## US-10-001: Dashboard Shell and Navigation (3 pts)

**As a** user
**I want** a clean, responsive dashboard layout
**So that** I can navigate between different features easily

### Acceptance Criteria

- [ ] Next.js 14 App Router setup
- [ ] Responsive sidebar navigation (collapsible on mobile)
- [ ] Dark/light theme toggle with localStorage persistence
- [ ] Navigation items: Dashboard, Agents, Memory, Settings
- [ ] Active route indicator
- [ ] Basic loading states
- [ ] Error boundary for graceful error handling

### Component Structure

```typescript
// Layout with sidebar
<RootLayout>
  <ThemeProvider>
    <Sidebar />
    <main>{children}</main>
  </ThemeProvider>
</RootLayout>

// Sidebar navigation
<Sidebar>
  <Logo />
  <NavItem href="/" icon={Home}>Dashboard</NavItem>
  <NavItem href="/agents" icon={Bot}>Agents</NavItem>
  <NavItem href="/memory" icon={Brain}>Memory</NavItem>
  <NavItem href="/settings" icon={Settings}>Settings</NavItem>
  <ThemeToggle />
</Sidebar>
```

### Pages to Create

- `/` - Dashboard home (placeholder)
- `/agents` - Agent list (placeholder)
- `/memory` - Memory browser (placeholder)
- `/settings` - Settings page (placeholder)

### Test Cases

```typescript
describe('Dashboard Shell', () => {
  it('renders sidebar navigation');
  it('highlights active route');
  it('collapses sidebar on mobile');
  it('toggles theme and persists');
  it('shows loading state');
  it('catches and displays errors');
});
```
