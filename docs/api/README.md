# API Reference

Cnidarian provides a REST API for agent management and a WebSocket API for real-time streaming.

## Base URL

```
http://localhost:3001/api
```

## Authentication

All endpoints except `/health` require authentication via JWT:

```bash
curl -H "Authorization: Bearer <token>" ...
```

See [Authentication](authentication.md) for details.

## Endpoints Overview

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server health check |

### Agents

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/agents` | List all agents |
| POST | `/api/agents` | Create an agent |
| GET | `/api/agents/:id` | Get agent details |
| PATCH | `/api/agents/:id` | Update agent |
| DELETE | `/api/agents/:id` | Delete agent |
| POST | `/api/agents/:id/message` | Send message to agent |

### Sessions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sessions` | List all sessions |
| POST | `/api/sessions` | Create a session |
| GET | `/api/sessions/:id` | Get session details |
| DELETE | `/api/sessions/:id` | End a session |
| GET | `/api/sessions/:id/messages` | Get session messages |

### Keys

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/keys` | List API keys (masked) |
| POST | `/api/keys` | Add API key |
| DELETE | `/api/keys/:id` | Remove API key |
| POST | `/api/keys/:id/test` | Test key validity |

### Environments

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/environments` | List environments |
| POST | `/api/environments` | Create environment |
| GET | `/api/environments/:id` | Get environment |
| DELETE | `/api/environments/:id` | Delete environment |
| POST | `/api/environments/:id/variables` | Add variable |
| PATCH | `/api/environments/:id/variables/:varId` | Update variable |
| DELETE | `/api/environments/:id/variables/:varId` | Delete variable |
| GET | `/api/environments/:id/export` | Export as .env file |

### Browser

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/browser/sessions` | List browser sessions |
| POST | `/api/browser/sessions` | Create session |
| GET | `/api/browser/sessions/:id` | Get session |
| DELETE | `/api/browser/sessions/:id` | Close session |
| POST | `/api/browser/sessions/:id/navigate` | Navigate |
| GET | `/api/browser/sessions/:id/screenshot` | Take screenshot |

### Workspaces

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/workspaces` | List workspaces |
| POST | `/api/workspaces` | Create workspace |
| GET | `/api/workspaces/:id` | Get workspace |
| DELETE | `/api/workspaces/:id` | Delete workspace |
| GET | `/api/workspaces/:id/files` | List files |
| GET | `/api/workspaces/:id/url` | Get code-server URL |

### MCP Servers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/mcp/servers` | List MCP servers |
| POST | `/api/mcp/servers` | Add MCP server |
| GET | `/api/mcp/servers/:name` | Get server details |
| DELETE | `/api/mcp/servers/:name` | Remove server |
| POST | `/api/mcp/servers/:name/connect` | Connect to server |
| POST | `/api/mcp/servers/:name/disconnect` | Disconnect |
| GET | `/api/mcp/servers/:name/tools` | Get available tools |
| GET | `/api/mcp/servers/:name/resources` | Get resources |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/telegram` | Telegram webhook |
| POST | `/api/webhooks/discord` | Discord webhook |
| GET | `/api/webhooks/whatsapp` | WhatsApp verification |
| POST | `/api/webhooks/whatsapp` | WhatsApp messages |

## WebSocket

Connect to `/ws/agents/:id` for real-time streaming:

```javascript
const ws = new WebSocket('ws://localhost:3001/ws/agents/agent_123');

ws.send(JSON.stringify({
  type: 'message',
  content: 'Hello, agent!'
}));

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(data.type, data.content);
};
```

See [WebSocket Streaming](websocket.md) for details.

## Error Responses

All errors follow this format:

```json
{
  "error": "Not Found",
  "message": "Agent not found",
  "statusCode": 404
}
```

Common status codes:

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Duplicate resource |
| 429 | Too Many Requests - Rate limited |
| 500 | Internal Server Error |
