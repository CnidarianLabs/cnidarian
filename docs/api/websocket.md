# WebSocket Streaming

Connect to `/ws/agents/:id` for real-time message streaming.

## Connection

```javascript
const ws = new WebSocket('ws://localhost:3001/ws/agents/agent_123');
```

## Message Types

### Sending Messages

```javascript
ws.send(JSON.stringify({
  type: 'message',
  content: 'Hello!',
  userId: 'user_123'
}));
```

### Receiving Responses

```javascript
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  switch (data.type) {
    case 'chunk':
      // Streaming token
      process.stdout.write(data.content);
      break;
    case 'complete':
      // Response complete
      console.log('\n', data.content);
      break;
    case 'tool_call':
      // Tool was executed
      console.log('Tool:', data.name, data.result);
      break;
    case 'error':
      // Error occurred
      console.error(data.message);
      break;
  }
};
```

## Authentication

Include token in connection URL:

```javascript
const ws = new WebSocket(
  'ws://localhost:3001/ws/agents/agent_123?token=' + jwt
);
```

## Heartbeat

The server sends ping frames every 30 seconds. The client should respond with pong frames to keep the connection alive.
