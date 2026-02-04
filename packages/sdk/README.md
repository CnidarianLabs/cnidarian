# @cnidarian/sdk

Unified SDK for Cnidarian AI agents - all packages in one import.

## Installation

```bash
npm install @cnidarian/sdk
# or
pnpm add @cnidarian/sdk
```

## Quick Start

```typescript
import { createCnidarian } from '@cnidarian/sdk';

// Create a fully configured agent
const cnidarian = await createCnidarian({
  agent: {
    name: 'my-agent',
    model: 'qwen2.5:72b'
  },
  llm: {
    provider: 'ollama',
    model: 'qwen2.5:72b'
  }
});

// Chat with the agent
const response = await cnidarian.chat('Hello! What can you help me with?');
console.log(response);
```

## Individual Imports

The SDK re-exports all packages. You can import specific modules:

```typescript
// All from one import
import {
  // Core types
  AgentConfig, Message, Memory,
  // Memory
  MemoryClient,
  // Orchestrator
  createSimpleGraph, ToolRegistry,
  // Gateway
  GatewayBridge,
  // Browser
  BrowserSessionManager,
  // IDE
  WorkspaceManager,
  // API
  createApp, startServer
} from '@cnidarian/sdk';

// Or use subpath exports
import { MemoryClient } from '@cnidarian/sdk/memory';
import { createSimpleGraph } from '@cnidarian/sdk/orchestrator';
import { BrowserSessionManager } from '@cnidarian/sdk/browser';
```

## Packages Included

| Package | Description |
|---------|-------------|
| `@cnidarian/core` | Types and utilities |
| `@cnidarian/memory` | PostgreSQL + pgvector storage |
| `@cnidarian/orchestrator` | LangGraph orchestration |
| `@cnidarian/gateway` | Multi-channel messaging |
| `@cnidarian/browser` | Playwright automation |
| `@cnidarian/ide` | Sandboxed workspaces |
| `@cnidarian/api` | REST API server |
| `@cnidarian/auth` | Web3 authentication |

## createCnidarian()

The convenience function creates a fully configured agent:

```typescript
const cnidarian = await createCnidarian({
  agent: {
    name: 'my-agent',
    model: 'gpt-4'
  },
  llm: {
    provider: 'ollama',  // 'ollama' | 'openai' | 'anthropic'
    host: 'http://localhost:11434',
    model: 'qwen2.5:72b'
  },
  database: {
    url: process.env.DATABASE_URL,
    ssl: 'require'
  },
  browser: true,  // Enable browser automation
  ide: true       // Enable IDE workspaces
});

// Methods
await cnidarian.chat('Hello');      // Send message, get response
cnidarian.getHistory();             // Get conversation history
cnidarian.clearHistory();           // Clear history
cnidarian.graph;                    // Access underlying LangGraph
cnidarian.tools;                    // Access tool registry
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
