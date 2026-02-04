# Sprint 07: Acceptance Criteria

---

## Sprint-Level Acceptance

The sprint is complete when:

1. [ ] All 21 story points delivered
2. [ ] All tests passing (target: 80+ new tests)
3. [ ] Dashboard buttons actually work
4. [ ] User can create, edit, delete agents via UI
5. [ ] User can chat with agents via web interface
6. [ ] API keys can be stored and used securely
7. [ ] Real-time streaming works in chat

---

## US-07-001: Connect Dashboard to API

### Functional Tests

```typescript
describe('Dashboard API Integration', () => {
  describe('Agent List', () => {
    it('fetches agents on mount', async () => {
      // Mock API returns 2 agents
      // Render AgentList component
      // Expect 2 agent cards displayed
    });

    it('shows loading state while fetching', async () => {
      // Delay mock response
      // Expect loading spinner visible
    });

    it('shows error state on fetch failure', async () => {
      // Mock API returns 500
      // Expect error message displayed
    });

    it('shows empty state when no agents', async () => {
      // Mock API returns empty array
      // Expect "Create your first agent" CTA
    });
  });

  describe('Create Agent', () => {
    it('opens modal on button click', async () => {
      // Click "Create Agent" button
      // Expect modal visible
    });

    it('validates required fields', async () => {
      // Submit empty form
      // Expect validation errors shown
    });

    it('creates agent on valid submit', async () => {
      // Fill form, submit
      // Expect POST /api/agents called
      // Expect modal closed
      // Expect list refreshed
    });

    it('shows error toast on failure', async () => {
      // Mock API returns 400
      // Submit form
      // Expect error toast displayed
    });
  });

  describe('Edit Agent', () => {
    it('loads agent data into form', async () => {
      // Click edit button
      // Expect form prefilled with agent data
    });

    it('updates agent on submit', async () => {
      // Change name, submit
      // Expect PATCH /api/agents/:id called
      // Expect list updated
    });
  });

  describe('Delete Agent', () => {
    it('shows confirmation dialog', async () => {
      // Click delete button
      // Expect confirmation dialog visible
    });

    it('deletes agent on confirm', async () => {
      // Confirm delete
      // Expect DELETE /api/agents/:id called
      // Expect agent removed from list
    });

    it('cancels delete on dismiss', async () => {
      // Dismiss dialog
      // Expect no API call
      // Expect agent still in list
    });
  });
});
```

### Visual Acceptance

- [ ] Agent cards show name, persona, status, actions
- [ ] Loading spinner matches design system
- [ ] Error messages are user-friendly
- [ ] Forms have proper validation feedback
- [ ] Toasts appear and dismiss correctly

---

## US-07-002: Chat Interface Component

### Functional Tests

```typescript
describe('Chat Interface', () => {
  describe('Message Display', () => {
    it('renders message history', async () => {
      // Load chat with 5 messages
      // Expect all 5 visible
    });

    it('distinguishes user and assistant messages', async () => {
      // Expect user messages right-aligned, blue
      // Expect assistant messages left-aligned, gray
    });

    it('auto-scrolls to newest message', async () => {
      // Add new message
      // Expect scroll position at bottom
    });

    it('shows timestamps on messages', async () => {
      // Expect relative time (e.g., "2m ago")
    });
  });

  describe('Message Input', () => {
    it('enables send when input not empty', async () => {
      // Type message
      // Expect send button enabled
    });

    it('sends message on button click', async () => {
      // Type, click send
      // Expect API called
      // Expect input cleared
    });

    it('sends message on Enter', async () => {
      // Type, press Enter
      // Expect API called
    });

    it('inserts newline on Shift+Enter', async () => {
      // Type, press Shift+Enter
      // Expect newline in input
    });

    it('disables input while sending', async () => {
      // Send message
      // Expect input disabled during request
    });
  });

  describe('Tool Calls', () => {
    it('displays tool call with name and args', async () => {
      // Receive message with tool call
      // Expect tool name displayed
      // Expect args shown (collapsed by default)
    });

    it('expands tool details on click', async () => {
      // Click tool call
      // Expect args visible
      // Expect result visible
    });

    it('shows loading state while tool executing', async () => {
      // Receive tool_call event
      // Expect spinner on tool
    });
  });

  describe('File Upload', () => {
    it('opens file picker on attach click', async () => {
      // Click attach button
      // Expect file input triggered
    });

    it('previews selected image', async () => {
      // Select image file
      // Expect preview shown
    });

    it('sends file with message', async () => {
      // Attach file, type message, send
      // Expect multipart request
    });
  });

  describe('Session Management', () => {
    it('creates new session on button click', async () => {
      // Click new session
      // Expect new session ID
      // Expect empty message list
    });

    it('loads previous session messages', async () => {
      // Select previous session
      // Expect old messages loaded
    });
  });
});
```

### Visual Acceptance

- [ ] Chat fills available space
- [ ] Messages have proper spacing and alignment
- [ ] Tool calls are visually distinct
- [ ] File preview shows thumbnail
- [ ] Typing indicator animates smoothly
- [ ] Input is always visible at bottom

---

## US-07-003: Key Management API

### Functional Tests

```typescript
describe('Key Management API', () => {
  describe('POST /api/keys', () => {
    it('creates encrypted key', async () => {
      const res = await request(app)
        .post('/api/keys')
        .send({ provider: 'openai', key: 'sk-test123456' });

      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.hint).toBe('3456'); // Last 4 chars
      expect(res.body.key).toBeUndefined(); // Never return full key
    });

    it('rejects invalid provider', async () => {
      const res = await request(app)
        .post('/api/keys')
        .send({ provider: 'invalid', key: 'test' });

      expect(res.status).toBe(400);
    });

    it('rejects empty key', async () => {
      const res = await request(app)
        .post('/api/keys')
        .send({ provider: 'openai', key: '' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/keys', () => {
    it('lists keys with masked values', async () => {
      // Create 2 keys
      const res = await request(app).get('/api/keys');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].key).toBeUndefined();
      expect(res.body[0].hint).toBeDefined();
    });
  });

  describe('DELETE /api/keys/:id', () => {
    it('deletes key', async () => {
      // Create key
      const created = await createKey('openai', 'sk-test');

      const res = await request(app)
        .delete(`/api/keys/${created.id}`);

      expect(res.status).toBe(204);
    });

    it('returns 404 for unknown key', async () => {
      const res = await request(app)
        .delete('/api/keys/unknown-id');

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/keys/:id/test', () => {
    it('tests valid OpenAI key', async () => {
      // Mock OpenAI API success
      const res = await request(app)
        .post(`/api/keys/${keyId}/test`);

      expect(res.status).toBe(200);
      expect(res.body.valid).toBe(true);
    });

    it('detects invalid key', async () => {
      // Mock OpenAI API 401
      const res = await request(app)
        .post(`/api/keys/${keyId}/test`);

      expect(res.status).toBe(200);
      expect(res.body.valid).toBe(false);
      expect(res.body.error).toBeDefined();
    });
  });
});
```

### Security Tests

```typescript
describe('Key Security', () => {
  it('encrypts key in database', async () => {
    await createKey('openai', 'sk-plaintext');

    // Query database directly
    const row = await db.query('SELECT key_encrypted FROM api_keys');

    // Encrypted value should not contain plaintext
    expect(row.key_encrypted).not.toContain('sk-plaintext');
  });

  it('never logs key value', async () => {
    const logs: string[] = [];
    jest.spyOn(console, 'log').mockImplementation((msg) => logs.push(msg));

    await request(app)
      .post('/api/keys')
      .send({ provider: 'openai', key: 'sk-secret123' });

    const allLogs = logs.join('\n');
    expect(allLogs).not.toContain('sk-secret123');
  });
});
```

---

## US-07-004: WebSocket Message Streaming

### Functional Tests

```typescript
describe('WebSocket Streaming', () => {
  describe('Connection', () => {
    it('upgrades HTTP to WebSocket', async () => {
      const ws = new WebSocket('ws://localhost:3001/ws/agents/test-id');
      await waitFor(() => ws.readyState === WebSocket.OPEN);
      expect(ws.readyState).toBe(WebSocket.OPEN);
      ws.close();
    });

    it('rejects invalid agent ID', async () => {
      const ws = new WebSocket('ws://localhost:3001/ws/agents/invalid');
      await waitFor(() => ws.readyState === WebSocket.CLOSED);
      expect(ws.readyState).toBe(WebSocket.CLOSED);
    });
  });

  describe('Messaging', () => {
    it('streams tokens one by one', async () => {
      const tokens: string[] = [];
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'token') tokens.push(msg.content);
      };

      ws.send(JSON.stringify({ type: 'message', content: 'Hello' }));

      await waitFor(() => tokens.length > 0);
      expect(tokens.length).toBeGreaterThan(1);
    });

    it('sends done event when complete', async () => {
      let done = false;
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'done') done = true;
      };

      ws.send(JSON.stringify({ type: 'message', content: 'Hello' }));

      await waitFor(() => done);
      expect(done).toBe(true);
    });

    it('sends error event on failure', async () => {
      // Mock LLM failure
      let error: string | undefined;
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'error') error = msg.error;
      };

      ws.send(JSON.stringify({ type: 'message', content: 'fail' }));

      await waitFor(() => error);
      expect(error).toBeDefined();
    });
  });

  describe('Heartbeat', () => {
    it('responds to ping with pong', async () => {
      let pong = false;
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'pong') pong = true;
      };

      ws.send(JSON.stringify({ type: 'ping' }));

      await waitFor(() => pong);
      expect(pong).toBe(true);
    });
  });

  describe('Reconnection', () => {
    it('reconnects after disconnect', async () => {
      // Close connection from server
      // Expect client to reconnect
      // Expect messages to resume
    });
  });
});
```

---

## Manual Testing Checklist

### Agent Management
- [ ] Create agent with name "Test Agent" and persona "ARCHITECT"
- [ ] Verify agent appears in list immediately
- [ ] Edit agent name to "Updated Agent"
- [ ] Verify name updates in list
- [ ] Delete agent
- [ ] Verify agent removed from list
- [ ] Refresh page, verify state persists

### Chat
- [ ] Select agent, open chat
- [ ] Send "Hello, how are you?"
- [ ] Verify response appears
- [ ] Send message requiring tool use (e.g., "What time is it?")
- [ ] Verify tool call displayed
- [ ] Upload an image, send with message
- [ ] Verify image preview shown
- [ ] Start new session
- [ ] Verify previous messages cleared
- [ ] Select previous session
- [ ] Verify old messages loaded

### API Keys
- [ ] Add OpenAI key
- [ ] Verify key shows as masked (****3456)
- [ ] Test key validity
- [ ] Verify test result displayed
- [ ] Delete key
- [ ] Verify key removed from list

### WebSocket
- [ ] Send message in chat
- [ ] Verify tokens stream in real-time
- [ ] Close browser tab, reopen
- [ ] Verify reconnection works
- [ ] Send another message
- [ ] Verify streaming resumes
