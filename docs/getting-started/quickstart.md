# Quick Start

This guide walks you through running Cnidarian and interacting with an agent.

## 1. Start Services

```bash
# Start PostgreSQL and the API
docker-compose --profile app up -d

# Check services are running
docker-compose ps
```

## 2. Create an Agent

Use the API to create your first agent:

```bash
curl -X POST http://localhost:3001/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Assistant",
    "persona": "helpful",
    "model": "qwen2.5:72b",
    "tools": ["web_search", "calculator"]
  }'
```

Response:
```json
{
  "id": "agent_abc123",
  "name": "Assistant",
  "persona": "helpful",
  "status": "idle",
  "createdAt": "2026-02-03T..."
}
```

## 3. Send a Message

Send a message to your agent:

```bash
curl -X POST http://localhost:3001/api/agents/agent_abc123/message \
  -H "Content-Type: application/json" \
  -d '{
    "content": "What is 25 * 4 + 10?",
    "userId": "user_123"
  }'
```

Response:
```json
{
  "response": {
    "content": "25 * 4 + 10 = 110",
    "toolCalls": [
      {
        "tool": "calculator",
        "args": { "expression": "25 * 4 + 10" },
        "result": "110"
      }
    ]
  }
}
```

## 4. Use the Dashboard

Open http://localhost:3000 in your browser to:

1. View all agents
2. Chat with agents in real-time
3. Configure agent settings
4. Monitor agent activity

## 5. Connect a Channel

Connect your agent to Telegram:

```bash
# Set your Telegram bot token
export TELEGRAM_BOT_TOKEN="your-bot-token"

# The gateway will automatically connect
```

Now users can chat with your agent via Telegram!

## What's Next?

- [First Agent](first-agent.md) - Deep dive into agent configuration
- [Architecture](../architecture/README.md) - Understand how Cnidarian works
- [API Reference](../api/README.md) - Complete API documentation
