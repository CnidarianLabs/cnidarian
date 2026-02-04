# REST API Reference

## Agents

### List Agents
```http
GET /api/agents
```

### Create Agent
```http
POST /api/agents
Content-Type: application/json

{
  "name": "Assistant",
  "model": "claude-3-opus-20240229",
  "tools": ["web_search"]
}
```

### Get Agent
```http
GET /api/agents/:id
```

### Update Agent
```http
PATCH /api/agents/:id
Content-Type: application/json

{
  "name": "Updated Name"
}
```

### Delete Agent
```http
DELETE /api/agents/:id
```

### Send Message
```http
POST /api/agents/:id/message
Content-Type: application/json

{
  "content": "Hello!",
  "userId": "user_123"
}
```

## Sessions

### List Sessions
```http
GET /api/sessions?agentId=:agentId
```

### Create Session
```http
POST /api/sessions
Content-Type: application/json

{
  "agentId": "agent_123",
  "userId": "user_123"
}
```

## See Also

- [Authentication](authentication.md)
- [WebSocket Streaming](websocket.md)
