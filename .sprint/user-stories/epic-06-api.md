# Epic 06: Express API

**Goal**: REST/WebSocket API for external integrations.

---

## User Stories

### US-06-001: Express Server Setup
**As a** developer
**I want** an Express server with TypeScript
**So that** external clients can interact with Cnidarian

**Acceptance Criteria**:
- [ ] Express server with TypeScript configuration
- [ ] Health check endpoint (`GET /health`)
- [ ] CORS configured for allowed origins
- [ ] Request logging with structured logs

**Test Cases**:
```typescript
it('responds to health check', async () => {
  const response = await request(app).get('/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});
```

---

### US-06-002: Agent CRUD Endpoints
**As a** developer
**I want** REST endpoints for agent management
**So that** I can create and configure agents programmatically

**Acceptance Criteria**:
- [ ] `POST /agents` - Create agent
- [ ] `GET /agents/:id` - Get agent info
- [ ] `PATCH /agents/:id` - Update agent config
- [ ] `DELETE /agents/:id` - Deactivate agent (soft delete)
- [ ] Validation with Zod schemas

**Test Cases**:
```typescript
it('creates agent', async () => {
  const response = await request(app)
    .post('/agents')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Test Agent', persona: 'ARCHITECT' });

  expect(response.status).toBe(201);
  expect(response.body.id).toBeDefined();
});

it('validates agent creation', async () => {
  const response = await request(app)
    .post('/agents')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: '' }); // Invalid

  expect(response.status).toBe(400);
  expect(response.body.errors).toBeDefined();
});
```

---

### US-06-003: Message Endpoint
**As a** developer
**I want** to send messages to agents via API
**So that** I can integrate agents into other systems

**Acceptance Criteria**:
- [ ] `POST /agents/:id/message` - Send message
- [ ] Request body: `{ text, metadata? }`
- [ ] Response: `{ response, sessionId, toolsUsed }`
- [ ] Respects rate limits

**Test Cases**:
```typescript
it('sends message and gets response', async () => {
  const response = await request(app)
    .post('/agents/sauls_bizdev/message')
    .set('Authorization', `Bearer ${token}`)
    .send({ text: 'Hello' });

  expect(response.status).toBe(200);
  expect(response.body.response).toBeDefined();
  expect(response.body.sessionId).toBeDefined();
});
```

---

### US-06-004: Memory Query Endpoint
**As a** developer
**I want** to query agent memories
**So that** I can build memory-aware integrations

**Acceptance Criteria**:
- [ ] `GET /agents/:id/memory` - List memories
- [ ] Query params: `query`, `limit`, `tier`, `after`, `before`
- [ ] Returns memories with relevance scores
- [ ] Pagination support

**Test Cases**:
```typescript
it('queries memories by similarity', async () => {
  const response = await request(app)
    .get('/agents/sauls_bizdev/memory')
    .set('Authorization', `Bearer ${token}`)
    .query({ query: 'project deadlines', limit: 5 });

  expect(response.status).toBe(200);
  expect(response.body.memories).toHaveLength(5);
  expect(response.body.memories[0].score).toBeGreaterThan(0);
});
```

---

### US-06-005: WebSocket Streaming
**As a** developer
**I want** real-time streaming responses
**So that** users see responses as they're generated

**Acceptance Criteria**:
- [ ] `WS /agents/:id/stream` - WebSocket endpoint
- [ ] Authentication via query param or first message
- [ ] Stream partial responses as they generate
- [ ] Heartbeat to keep connection alive
- [ ] Graceful reconnection support

**Test Cases**:
```typescript
it('streams response in real-time', (done) => {
  const ws = new WebSocket(`ws://localhost:3000/agents/sauls_bizdev/stream?token=${token}`);

  const chunks: string[] = [];

  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.type === 'chunk') {
      chunks.push(msg.content);
    }
    if (msg.type === 'done') {
      expect(chunks.length).toBeGreaterThan(1);
      ws.close();
      done();
    }
  });

  ws.on('open', () => {
    ws.send(JSON.stringify({ text: 'Tell me a story' }));
  });
});
```

---

### US-06-006: Rate Limiting
**As a** platform admin
**I want** API rate limiting
**So that** no client can overwhelm the system

**Acceptance Criteria**:
- [ ] Rate limit by API key / user
- [ ] Configurable limits per endpoint
- [ ] Rate limit headers in response
- [ ] 429 response when limited

**Test Cases**:
```typescript
it('returns rate limit headers', async () => {
  const response = await request(app)
    .post('/agents/sauls_bizdev/message')
    .set('Authorization', `Bearer ${token}`)
    .send({ text: 'Hello' });

  expect(response.headers['x-ratelimit-limit']).toBeDefined();
  expect(response.headers['x-ratelimit-remaining']).toBeDefined();
});

it('returns 429 when rate limited', async () => {
  // Send many requests quickly
  const requests = Array(100).fill(null).map(() =>
    request(app)
      .post('/agents/sauls_bizdev/message')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Hello' })
  );

  const responses = await Promise.all(requests);
  const limited = responses.filter(r => r.status === 429);

  expect(limited.length).toBeGreaterThan(0);
});
```

---

### US-06-007: API Documentation
**As a** developer
**I want** OpenAPI documentation
**So that** I can understand and test the API

**Acceptance Criteria**:
- [ ] OpenAPI 3.0 spec generated from types
- [ ] Swagger UI at `/docs`
- [ ] Examples for each endpoint
- [ ] Authentication documented

**Test Cases**:
```typescript
it('serves swagger UI', async () => {
  const response = await request(app).get('/docs');

  expect(response.status).toBe(200);
  expect(response.text).toContain('swagger-ui');
});

it('serves OpenAPI spec', async () => {
  const response = await request(app).get('/docs/openapi.json');

  expect(response.status).toBe(200);
  expect(response.body.openapi).toBe('3.0.0');
});
```

---

## Dependencies

- Epic 01 (Foundation)
- Epic 03 (Orchestrator) for message handling
- Epic 05 (Auth) for authentication

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-06-001 | 2 | Basic Express setup |
| US-06-002 | 5 | CRUD with validation |
| US-06-003 | 3 | Message handling |
| US-06-004 | 3 | Memory queries |
| US-06-005 | 5 | WebSocket streaming |
| US-06-006 | 3 | Rate limiting |
| US-06-007 | 3 | Documentation |
| **Total** | **24** | |

---

## Sprint Assignment

**Sprint 07**: US-06-001, US-06-002, US-06-003
**Sprint 08**: US-06-004, US-06-005, US-06-006, US-06-007
