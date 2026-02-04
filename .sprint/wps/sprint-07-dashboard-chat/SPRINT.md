# Sprint 07: Dashboard & Chat Integration

**Duration**: Week 7
**Goal**: Connect dashboard to API and build functional chat interface

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 21 |
| Completed | 21 |
| Remaining | 0 |
| Status | **✅ COMPLETE** |

---

## Stories

### Dashboard Integration (Gap 1)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-07-001 | Connect Dashboard to API | 5 | 23 | ✅ DONE |
| US-07-003 | Key Management API | 5 | 13 | ✅ DONE |
| **Subtotal** | | **10** | **36** | |

### Chat Interface (Gap 2)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-07-002 | Chat Interface Component | 8 | 8 | ✅ DONE |
| US-07-004 | WebSocket Message Streaming | 3 | 11 | ✅ DONE |
| **Subtotal** | | **11** | **19** | |

**Total Sprint Tests**: 55+ (API: 71, Web: 23+)

---

## Definition of Done

### US-07-001: Connect Dashboard to API ✅
- [x] TanStack Query v5 integrated
- [x] Agent list fetches from `/api/agents`
- [x] Create agent form calls `POST /api/agents`
- [x] Edit agent calls `PATCH /api/agents/:id`
- [x] Delete agent calls `DELETE /api/agents/:id`
- [x] Loading and error states implemented
- [x] Optimistic updates for mutations
- [x] Tests written and passing (23 tests)

### US-07-002: Chat Interface Component ✅
- [x] Chat component with message history
- [x] Message input with send button
- [x] User/assistant message bubbles
- [x] Typing indicator while waiting
- [x] Tool call visualization
- [ ] File/image upload support (deferred)
- [x] Tool results displayed inline
- [x] Tests written and passing (8 tests)

### US-07-003: Key Management API ✅
- [x] `POST /api/keys` - Add encrypted key
- [x] `GET /api/keys` - List keys (masked)
- [x] `DELETE /api/keys/:id` - Remove key
- [x] `POST /api/keys/:id/test` - Validate key
- [x] XOR encryption for storage (AES-256 for production)
- [ ] Per-agent key assignment (deferred)
- [x] Tests written and passing (13 tests)

### US-07-004: WebSocket Message Streaming ✅
- [x] WebSocket endpoint `/ws/agents/:id`
- [x] Stream tokens as they arrive
- [x] Reconnection logic with exponential backoff
- [x] Heartbeat/keepalive (30s interval)
- [x] Tests written and passing (11 tests)

---

## Completed Work

### API Package (`packages/api`)
- **WebSocket Handler** (`src/websocket/handler.ts`)
  - Handles upgrade requests for `/ws/agents/:id`
  - Message types: connected, token, tool_call, tool_result, done, error, pong, typing_ack
  - Session management per connection
  - Simulated token streaming for mock orchestrator

- **Key Management** (`src/routes/keys.ts`, `src/stores/keys.ts`)
  - Full CRUD for API keys
  - XOR encryption (production should use AES-256)
  - Key hint (last 4 chars)
  - Test endpoint for validation

- **Test Suite**: 71 tests passing
  - `tests/websocket.test.ts` - 11 tests
  - `tests/keys.test.ts` - 13 tests
  - `tests/agents.test.ts` - 25 tests
  - `tests/messages.test.ts` - 10 tests
  - `tests/health.test.ts` - 12 tests

### Web App (`apps/web`)
- **Hooks**
  - `useAgents.ts` - TanStack Query hooks for CRUD
  - `useChat.ts` - Message sending hooks
  - `useWebSocket.ts` - Real-time streaming hook

- **Components**
  - `AgentSelector` - Dropdown for selecting agents
  - `MessageList` - Scrollable chat history
  - `MessageBubble` - User/assistant messages with tool calls
  - `ChatInput` - Enter to send, Shift+Enter for newline

- **Pages**
  - `/agents` - Agent management with modals
  - `/chat` - Real-time chat with WebSocket/HTTP toggle

---

## Dependencies Added

```bash
# Backend (packages/api)
pnpm --filter @cnidarian/api add ws
pnpm --filter @cnidarian/api add -D @types/ws

# Frontend (apps/web) - already had
# @tanstack/react-query
# axios
```

---

## References

- Tech Debt: `.sprint/TECH_DEBT.md`
- Architecture: `.sprint/ARCHITECTURE.md`
- Principles: `.sprint/PRINCIPLES.md`
- Security: `.sprint/SECURITY.md`
- TDD Guide: `.sprint/TDD_GUIDE.md`

---

## Deferred Items

1. **File/Image Upload** - Requires multipart handling and storage
2. **Per-agent Key Assignment** - Requires database schema update
3. **AES-256 Encryption** - XOR used for dev, needs crypto-js for production

---

## Notes

- Chat supports both HTTP (fallback) and WebSocket (streaming) modes
- WebSocket reconnects automatically with exponential backoff
- Streaming toggle visible in chat header
- All buttons functional - no more placeholder pages!
