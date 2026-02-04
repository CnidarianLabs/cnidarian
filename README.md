# Cnidarian

> AI agents that flow naturally

[![npm version](https://img.shields.io/npm/v/@cnidarian/sdk.svg)](https://www.npmjs.com/package/@cnidarian/sdk)
[![PyPI version](https://img.shields.io/pypi/v/cnidarian.svg)](https://pypi.org/project/cnidarian/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

## Quick Start

```bash
# Install CLI
npm install -g @cnidarian/cli

# Initialize project
cnidarian init

# Start services
cnidarian start

# Chat with your agent
cnidarian chat
```

## What is Cnidarian?

Cnidarian is a unified AI agent distribution combining:

- **Multi-channel messaging** - Telegram, Discord, WhatsApp integration
- **Semantic memory** - PostgreSQL + pgvector for long-term context
- **Browser automation** - Sandboxed Playwright for web interactions
- **IDE integration** - Code-server for agent-driven development
- **Web3 accountability** - On-chain agent registry for verification

## Installation

### CLI (Recommended)

```bash
npm install -g @cnidarian/cli
```

### TypeScript SDK

```bash
npm install @cnidarian/sdk
# or
pnpm add @cnidarian/sdk
```

### Python SDK

```bash
pip install cnidarian
```

## Usage

### TypeScript

```typescript
import { createCnidarian } from '@cnidarian/sdk';

const agent = await createCnidarian({
  model: 'qwen2.5:72b',
  ollamaHost: 'http://localhost:11434',
});

const response = await agent.chat('Hello! What can you help me with?');
console.log(response);
```

### Python

```python
from cnidarian import Cnidarian

async with Cnidarian(api_key="your-key") as client:
    response = await client.chat(
        message="Hello!",
        agent_id="your-agent-id"
    )
    print(response.message.content)
```

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      CNIDARIAN CORE                              │
├─────────────────────────────────────────────────────────────────┤
│  @cnidarian/orchestrator  │  LangGraph-style agent graphs       │
│  @cnidarian/memory        │  PostgreSQL + pgvector storage      │
│  @cnidarian/gateway       │  Multi-channel message routing      │
├─────────────────────────────────────────────────────────────────┤
│                      SANDBOXED TOOLS                             │
├─────────────────────────────────────────────────────────────────┤
│  @cnidarian/browser       │  Playwright automation              │
│  @cnidarian/ide           │  code-server integration            │
├─────────────────────────────────────────────────────────────────┤
│                      INFRASTRUCTURE                              │
├─────────────────────────────────────────────────────────────────┤
│  @cnidarian/api           │  REST + WebSocket API               │
│  @cnidarian/auth          │  Privy + Web3 authentication        │
└─────────────────────────────────────────────────────────────────┘
```

## Packages

| Package | Description | npm |
|---------|-------------|-----|
| [@cnidarian/cli](./packages/cli) | Command-line interface | [![npm](https://img.shields.io/npm/v/@cnidarian/cli.svg)](https://www.npmjs.com/package/@cnidarian/cli) |
| [@cnidarian/sdk](./packages/sdk) | Meta package with all exports | [![npm](https://img.shields.io/npm/v/@cnidarian/sdk.svg)](https://www.npmjs.com/package/@cnidarian/sdk) |
| [@cnidarian/core](./packages/core) | Shared types and templates | [![npm](https://img.shields.io/npm/v/@cnidarian/core.svg)](https://www.npmjs.com/package/@cnidarian/core) |
| [@cnidarian/memory](./packages/memory) | PostgreSQL + pgvector storage | [![npm](https://img.shields.io/npm/v/@cnidarian/memory.svg)](https://www.npmjs.com/package/@cnidarian/memory) |
| [@cnidarian/orchestrator](./packages/orchestrator) | LangGraph agent orchestration | [![npm](https://img.shields.io/npm/v/@cnidarian/orchestrator.svg)](https://www.npmjs.com/package/@cnidarian/orchestrator) |
| [@cnidarian/gateway](./packages/gateway) | Multi-channel messaging | [![npm](https://img.shields.io/npm/v/@cnidarian/gateway.svg)](https://www.npmjs.com/package/@cnidarian/gateway) |
| [@cnidarian/browser](./packages/browser) | Playwright automation | [![npm](https://img.shields.io/npm/v/@cnidarian/browser.svg)](https://www.npmjs.com/package/@cnidarian/browser) |
| [@cnidarian/ide](./packages/ide) | code-server integration | [![npm](https://img.shields.io/npm/v/@cnidarian/ide.svg)](https://www.npmjs.com/package/@cnidarian/ide) |
| [@cnidarian/api](./packages/api) | REST + WebSocket API | [![npm](https://img.shields.io/npm/v/@cnidarian/api.svg)](https://www.npmjs.com/package/@cnidarian/api) |
| [@cnidarian/auth](./packages/auth) | Web3 authentication | [![npm](https://img.shields.io/npm/v/@cnidarian/auth.svg)](https://www.npmjs.com/package/@cnidarian/auth) |

## Data Privacy

Your data stays on **your** infrastructure:

- **Local by default** - SQLite fallback when no PostgreSQL configured
- **No telemetry** - We don't collect usage data
- **BYOD model** - Cloud deployments use your own database
- **Full control** - Export, migrate, or delete your data anytime

```bash
# Data stored locally at:
~/.cnidarian/data.db      # SQLite database
~/.cnidarian/config.json  # Configuration
```

## Development

```bash
# Clone repository
git clone https://github.com/saulbuilds/cnidarian.git
cd cnidarian

# Install dependencies
pnpm install

# Start development services
docker-compose up -d postgres redis

# Run tests
pnpm test

# Build all packages
pnpm build
```

## Documentation

- [Getting Started](https://docs.cnidarian.org/getting-started)
- [API Reference](https://docs.cnidarian.org/api)
- [Configuration](https://docs.cnidarian.org/configuration)
- [Deployment](https://docs.cnidarian.org/deployment)

## Cloud API

For managed deployments: [cnidarian.cloud](https://cnidarian.cloud)

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

MIT - see [LICENSE](./LICENSE) for details.

---

Built with care by [Saul Loveman](https://github.com/saulbuilds)
