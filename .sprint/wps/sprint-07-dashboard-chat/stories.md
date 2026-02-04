# Sprint 07: Story Details

---

## US-07-001: Connect Dashboard to API

**As a** user
**I want** the dashboard to fetch and display real data from the API
**So that** I can actually manage my agents instead of seeing placeholder content

### Acceptance Criteria

1. **Agent List**
   - Fetches agents from `GET /api/agents`
   - Shows loading spinner while fetching
   - Shows error message if fetch fails
   - Empty state with "Create your first agent" CTA

2. **Create Agent**
   - Form validates input with Zod
   - Submits to `POST /api/agents`
   - Shows loading state during submit
   - Closes modal and refreshes list on success
   - Shows error toast on failure

3. **Edit Agent**
   - Loads agent data into form
   - Submits to `PATCH /api/agents/:id`
   - Optimistic update for better UX
   - Rollback on error

4. **Delete Agent**
   - Confirmation dialog before delete
   - Calls `DELETE /api/agents/:id`
   - Removes from list immediately (optimistic)
   - Error toast with rollback if fails

5. **State Management**
   - TanStack Query for server state
   - Automatic refetch on window focus
   - Stale time: 5 minutes
   - Cache invalidation on mutations

### Technical Notes

```typescript
// Query keys structure
const queryKeys = {
  agents: {
    all: ['agents'] as const,
    detail: (id: string) => ['agents', id] as const,
  },
};

// API client setup
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
});
```

### Points: 5

---

## US-07-002: Chat Interface Component

**As a** user
**I want** to chat with my agents through a web interface
**So that** I can interact with AI without using the CLI

### Acceptance Criteria

1. **Message Display**
   - Scrollable message history
   - User messages aligned right (blue bubble)
   - Assistant messages aligned left (gray bubble)
   - Timestamps on each message
   - Auto-scroll to newest message

2. **Message Input**
   - Text input with placeholder "Message your agent..."
   - Send button (active when input not empty)
   - Enter to send, Shift+Enter for newline
   - Character count indicator
   - Disabled while sending

3. **Tool Calls**
   - Collapsible tool call display
   - Shows tool name and arguments
   - Shows tool result (formatted JSON)
   - Loading spinner while tool executing
   - Error state if tool fails

4. **File Upload**
   - Attach button opens file picker
   - Supports images (jpg, png, gif, webp)
   - Supports documents (pdf, txt, md)
   - Preview before sending
   - Upload progress indicator

5. **Session Management**
   - New session button
   - Session selector dropdown
   - Session persists in URL
   - Load previous session messages

6. **Real-time Updates**
   - Typing indicator while agent responding
   - Token streaming (when WebSocket available)
   - Reconnection on disconnect

### Technical Notes

```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: ToolCall[];
  files?: FileAttachment[];
  createdAt: Date;
}

interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
  status: 'pending' | 'success' | 'error';
}
```

### Points: 8

---

## US-07-003: Key Management API

**As a** user
**I want** to securely store my LLM provider API keys
**So that** my agents can use external services without exposing credentials

### Acceptance Criteria

1. **Add Key**
   - `POST /api/keys`
   - Body: `{ provider, key, name? }`
   - Providers: openai, anthropic, ollama, replicate
   - Key encrypted with AES-256 before storage
   - Returns masked key (last 4 chars only)

2. **List Keys**
   - `GET /api/keys`
   - Returns array with id, provider, name, hint, createdAt
   - Never returns full key

3. **Delete Key**
   - `DELETE /api/keys/:id`
   - Returns 204 on success
   - Returns 404 if not found

4. **Test Key**
   - `POST /api/keys/:id/test`
   - Decrypts key, makes test API call
   - Returns `{ valid: boolean, error?: string }`
   - Test endpoints per provider:
     - OpenAI: GET /v1/models
     - Anthropic: GET /v1/models
     - Ollama: GET /api/tags

5. **Per-Agent Assignment**
   - `PATCH /api/agents/:id`
   - Body: `{ keyOverrides: { openai: 'key-id' } }`
   - Agent uses assigned key instead of default

6. **Security**
   - Keys encrypted at rest (AES-256)
   - Encryption key from environment variable
   - Keys never logged
   - Keys never returned in full

### Technical Notes

```typescript
// Database schema
export const apiKeys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: text('owner_id').notNull(),
  provider: text('provider').notNull(), // openai, anthropic, etc.
  keyEncrypted: text('key_encrypted').notNull(),
  keyHint: text('key_hint').notNull(), // Last 4 chars
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Encryption utility
const ENCRYPTION_SECRET = process.env.ENCRYPTION_SECRET;
if (!ENCRYPTION_SECRET) throw new Error('ENCRYPTION_SECRET required');
```

### Points: 5

---

## US-07-004: WebSocket Message Streaming

**As a** user
**I want** to see agent responses stream in real-time
**So that** I don't have to wait for the full response before seeing anything

### Acceptance Criteria

1. **WebSocket Endpoint**
   - `WS /ws/agents/:id`
   - Upgrades from HTTP connection
   - Requires valid session

2. **Client Messages**
   - `{ type: 'message', content: string, sessionId: string }`
   - `{ type: 'ping' }` - Keepalive

3. **Server Messages**
   - `{ type: 'token', content: string }` - Single token
   - `{ type: 'tool_call', name, args }` - Tool starting
   - `{ type: 'tool_result', name, result }` - Tool finished
   - `{ type: 'done' }` - Response complete
   - `{ type: 'error', error: string }` - Error occurred
   - `{ type: 'pong' }` - Keepalive response

4. **Reconnection**
   - Auto-reconnect on disconnect
   - Exponential backoff (1s, 2s, 4s, 8s, max 30s)
   - Resume session on reconnect
   - Queue messages while disconnected

5. **Heartbeat**
   - Client sends ping every 30 seconds
   - Server responds with pong
   - Connection closed if no pong in 60 seconds

### Technical Notes

```typescript
// Server-side with ws
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  // Authenticate, extract agentId
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

// Client-side hook
function useAgentWebSocket(agentId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  // WebSocket logic with reconnection
}
```

### Points: 3

---

## Story Dependencies

```
US-07-001 (API Connection)
    │
    ├──► US-07-002 (Chat Interface)
    │        │
    │        └──► US-07-004 (WebSocket Streaming)
    │
    └──► US-07-003 (Key Management)
```

1. Connect dashboard to API first (foundation for all)
2. Chat interface depends on API connection
3. WebSocket enhances chat (not blocking)
4. Key management is independent but needed for real LLM calls
