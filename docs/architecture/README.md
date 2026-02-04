# Architecture Overview

Cnidarian is built as a modular monorepo with clear separation of concerns.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CNIDARIAN                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         Web Dashboard                                  │  │
│  │  Next.js 14 + TanStack Query + Zustand + Tailwind                     │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                    │                                         │
│                    ┌───────────────┴────────────────┐                       │
│                    │       REST + WebSocket          │                       │
│                    └───────────────┬────────────────┘                       │
│                                    │                                         │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         API Layer                                      │  │
│  │  Express 4.x + Zod Validation + JWT Auth                              │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                    │                                         │
│       ┌────────────────────────────┼────────────────────────────┐           │
│       │                            │                            │           │
│       ▼                            ▼                            ▼           │
│  ┌─────────┐              ┌──────────────┐              ┌─────────────┐    │
│  │ Gateway │              │ Orchestrator │              │   Memory    │    │
│  │         │───────────▶  │              │  ◀──────────│             │    │
│  │Telegram │              │  LangGraph   │              │  pgvector   │    │
│  │Discord  │              │  Checkpoints │              │  Semantic   │    │
│  │WhatsApp │              │  Tools       │              │  Embeddings │    │
│  └─────────┘              └──────────────┘              └─────────────┘    │
│                                    │                                         │
│                    ┌───────────────┴────────────────┐                       │
│                    │                                │                        │
│                    ▼                                ▼                        │
│             ┌───────────┐                    ┌───────────┐                  │
│             │  Browser  │                    │    IDE    │                  │
│             │Playwright │                    │code-server│                  │
│             └───────────┘                    └───────────┘                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                           ┌─────────┴─────────┐
                           │    PostgreSQL     │
                           │    + pgvector     │
                           └───────────────────┘
```

## Package Responsibilities

### @cnidarian/core

Shared foundation:
- Zod schemas for type validation
- TypeScript interfaces
- Template utilities for agent prompts

### @cnidarian/memory

Persistent storage:
- PostgreSQL with pgvector extension
- Three-tier memory (short-term, episodic, semantic)
- Hybrid search (vector + keyword)
- Session and checkpoint storage

### @cnidarian/orchestrator

Agent execution:
- LangGraph-style state machines
- Tool registry and execution
- LLM provider abstraction
- Checkpoint save/restore

### @cnidarian/gateway

Channel bridge:
- EventEmitter-based message routing
- Adapter pattern for channels
- Session lifecycle management
- Error classification and retry

### @cnidarian/browser

Web automation:
- Playwright-based sessions
- Screenshot and DOM extraction
- Isolated browser contexts
- Security sandboxing

### @cnidarian/ide

Code workspace:
- code-server integration
- File operations with security
- Terminal command allowlist
- Git operations

### @cnidarian/api

HTTP interface:
- Express REST endpoints
- WebSocket streaming
- JWT authentication
- Rate limiting

### @cnidarian/auth

Web3 authentication:
- Wagmi v2 hooks
- AgentRegistry contract interaction
- Privy SDK integration

## Data Flow

See [Data Flow](data-flow.md) for detailed message processing flow.

## Security Model

See [Security Model](security.md) for security considerations.
