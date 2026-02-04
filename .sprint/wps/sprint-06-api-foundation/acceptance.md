# Sprint 06 Acceptance Criteria

## Sprint Success Criteria

The sprint is complete when:

1. **API Server Running**
   ```bash
   curl http://localhost:3001/health
   # Returns { "status": "ok", "timestamp": "..." }
   ```

2. **Agent CRUD Working**
   ```bash
   # Create agent
   curl -X POST http://localhost:3001/api/agents \
     -H "Content-Type: application/json" \
     -d '{"name":"Test Agent","persona":"ARCHITECT"}'
   # Returns created agent with id

   # List agents
   curl http://localhost:3001/api/agents
   # Returns paginated list

   # Get agent
   curl http://localhost:3001/api/agents/{id}
   # Returns agent details

   # Update agent
   curl -X PATCH http://localhost:3001/api/agents/{id} \
     -H "Content-Type: application/json" \
     -d '{"status":"active"}'
   # Returns updated agent

   # Delete agent
   curl -X DELETE http://localhost:3001/api/agents/{id}
   # Returns 204
   ```

3. **Message Endpoint Working**
   ```bash
   curl -X POST http://localhost:3001/api/agents/{id}/message \
     -H "Content-Type: application/json" \
     -d '{"text":"Hello, agent!"}'
   # Returns { "response": "...", "sessionId": "...", "toolsUsed": [] }
   ```

4. **Dashboard Loads**
   ```bash
   open http://localhost:3000
   # Shows dashboard with sidebar navigation
   # Theme toggle works
   # Navigation between pages works
   ```

5. **All Tests Pass**
   ```bash
   pnpm test
   # All tests passing including new API tests
   ```

---

## Story Acceptance

### US-06-001: Express Server Setup

| Criterion | Verified |
|-----------|----------|
| Health endpoint returns 200 with status | [ ] |
| CORS allows configured origins | [ ] |
| Request logging captures method, path, status | [ ] |
| Error responses use consistent format | [ ] |
| Server starts and shuts down gracefully | [ ] |

### US-06-002: Agent CRUD Endpoints

| Criterion | Verified |
|-----------|----------|
| POST /api/agents creates agent | [ ] |
| GET /api/agents returns paginated list | [ ] |
| GET /api/agents/:id returns agent | [ ] |
| PATCH /api/agents/:id updates agent | [ ] |
| DELETE /api/agents/:id soft deletes | [ ] |
| Validation returns 400 for invalid input | [ ] |
| Returns 404 for non-existent agents | [ ] |

### US-06-003: Message Endpoint

| Criterion | Verified |
|-----------|----------|
| POST /api/agents/:id/message works | [ ] |
| Creates session if not provided | [ ] |
| Returns response and sessionId | [ ] |
| Returns toolsUsed array | [ ] |
| Returns 404 for missing agent | [ ] |

### US-10-001: Dashboard Shell

| Criterion | Verified |
|-----------|----------|
| Sidebar navigation renders | [ ] |
| Active route highlighted | [ ] |
| Mobile responsive (collapsible) | [ ] |
| Theme toggle works | [ ] |
| Theme persists in localStorage | [ ] |
| All placeholder pages load | [ ] |

---

## Verification Commands

```bash
# Run API tests
pnpm --filter @cnidarian/api test

# Run all tests
pnpm test

# Start API server
pnpm --filter @cnidarian/api dev

# Start web app
pnpm --filter web dev

# Build all
pnpm build
```
