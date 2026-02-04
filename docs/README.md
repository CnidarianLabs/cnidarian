# Cnidarian

> AI tooling that flows naturally, adapts to any environment, and connects everything.

Cnidarian is a unified AI agent distribution combining:

- **Multi-channel messaging** via OpenClaw gateway (Telegram, Discord, WhatsApp)
- **LangGraph orchestration** with state persistence and checkpointing
- **Semantic memory** with PostgreSQL + pgvector for hybrid search
- **Sandboxed browser** for autonomous web interactions
- **Virtual IDE** for agent code editing
- **Web3 accountability** via on-chain agent registry

## Quick Links

- [Getting Started](getting-started/README.md) - Set up your first agent
- [API Reference](api/README.md) - REST and WebSocket endpoints
- [Architecture](architecture/README.md) - System design and data flow
- [Configuration](configuration/README.md) - Agent and channel setup
- [Deployment](deployment/README.md) - Production deployment guides

## Features

### Agent Orchestration

Build complex AI workflows with LangGraph-style state machines:

```typescript
import { createBaseGraph, ToolRegistry } from '@cnidarian/orchestrator';

const tools = new ToolRegistry();
tools.register('web_search', webSearchTool);
tools.register('browser_navigate', browserNavigateTool);

const graph = createBaseGraph({
  tools,
  memory: memoryClient,
  llm: ollamaProvider,
});
```

### Multi-Channel Gateway

Connect your agents to any communication platform:

```typescript
import { GatewayBridge, TelegramAdapter } from '@cnidarian/gateway';

const bridge = new GatewayBridge(orchestrator);
const telegram = new TelegramAdapter({ botToken: process.env.TELEGRAM_TOKEN });

bridge.registerAdapter(telegram);
await telegram.start();
```

### Semantic Memory

Store and retrieve memories with vector similarity search:

```typescript
import { MemoryClient } from '@cnidarian/memory';

const memory = new MemoryClient(db, embedder);

// Store a memory
await memory.store(agentId, 'User prefers TypeScript', {
  tier: 'semantic',
  importance: 0.8,
});

// Search memories
const relevant = await memory.search(agentId, 'programming languages', { limit: 5 });
```

### Browser Automation

Give agents the ability to browse the web:

```typescript
import { BrowserSessionManager } from '@cnidarian/browser';

const browser = new BrowserSessionManager();
const session = await browser.create(agentId);

await session.navigate('https://example.com');
const screenshot = await session.screenshot();
const dom = await session.extractDOM();
```

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CNIDARIAN                                 │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌──────────────┐  ┌─────────────┐  ┌───────────┐ │
│  │ Gateway │──│ Orchestrator │──│   Memory    │──│  Browser  │ │
│  └─────────┘  └──────────────┘  └─────────────┘  └───────────┘ │
│       │              │                                │         │
│  Telegram       LangGraph            pgvector      Playwright   │
│  Discord        Tool Exec            Embeddings                 │
│  WhatsApp       Checkpoints          Hybrid Search              │
└─────────────────────────────────────────────────────────────────┘
```

## Requirements

- Node.js 20+
- pnpm 9.x
- PostgreSQL 16 with pgvector extension
- Docker (for development)

## License

MIT
