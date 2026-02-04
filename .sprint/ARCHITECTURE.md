# Cnidarian Architecture Document

## Overview

Cnidarian is a unified AI agent distribution combining messaging, orchestration, memory, sandboxed environments, and Web3 identity into a cohesive platform.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CNIDARIAN CORE                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────┐    ┌──────────────────┐    ┌──────────────────┐   │
│  │   Gateway   │───▶│   Orchestrator   │───▶│     Memory       │   │
│  │  (OpenClaw) │    │   (LangGraph)    │    │   (pgvector)     │   │
│  └─────────────┘    └────────┬─────────┘    └──────────────────┘   │
│         │                    │                                      │
│         │           ┌────────┴────────┐                            │
│         │           ▼                 ▼                            │
│         │    ┌───────────┐     ┌───────────┐                       │
│         │    │  Browser  │     │    IDE    │                       │
│         │    │ (sandbox) │     │ (sandbox) │                       │
│         │    └───────────┘     └───────────┘                       │
│         │                                                          │
│         ▼                                                          │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                      Channels                                │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │   │
│  │  │ Telegram │  │ Discord  │  │ WhatsApp │  │   API    │    │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────┐
                    │   On-Chain Registry     │
                    │  (Agent Identity/Rep)   │
                    └─────────────────────────┘
```

---

## Package Structure

```
packages/
├── core/           # Shared types, utilities, configuration
├── gateway/        # OpenClaw wrapper, channel adapters
├── orchestrator/   # LangGraph graphs, nodes, checkpointing
├── memory/         # PostgreSQL + pgvector, Drizzle ORM
├── auth/           # Privy + Wagmi, wallet management
├── api/            # Express REST/WebSocket API
├── browser/        # Playwright wrapper, browser-use integration
├── ide/            # code-server wrapper, workspace management
└── ui/             # Admin dashboard (optional)

apps/
├── cli/            # Cnidarian CLI
├── worker/         # Background job processor
└── sandbox/        # Container orchestration

docker/
├── browser/        # Chromium container
└── ide/            # code-server container

contracts/
└── AgentRegistry.sol
```

---

## Key Architectural Decisions

### ADR-001: Monorepo with pnpm Workspaces
**Context**: Need to manage multiple interdependent packages.
**Decision**: Use pnpm workspaces for dependency management and build orchestration.
**Consequences**: Shared tooling, atomic commits across packages, faster installs.

### ADR-002: LangGraph for Orchestration
**Context**: Agents need stateful multi-step workflows with checkpointing.
**Decision**: Use LangGraph state machines over custom orchestration.
**Consequences**: Built-in persistence, human-in-the-loop, well-tested patterns.

### ADR-003: pgvector for Memory
**Context**: Need hybrid semantic + keyword search with persistence.
**Decision**: PostgreSQL with pgvector extension via Drizzle ORM.
**Consequences**: Single database for all storage, ACID guarantees, production-ready.

### ADR-004: Docker for Sandbox Isolation
**Context**: Browser and IDE need security isolation from host.
**Decision**: Run sandboxed environments in Docker containers.
**Consequences**: Reproducible, resource-limited, easy to scale.

### ADR-005: Playwright over Chromium Fork
**Context**: Agents need web browsing capability.
**Decision**: Use Playwright for browser automation, not fork Chromium.
**Consequences**: Lower maintenance, cross-browser support, sufficient control.

### ADR-006: code-server over VSCode Fork
**Context**: Agents need IDE capability for code editing.
**Decision**: Use code-server (browser VSCode) instead of forking.
**Consequences**: Battle-tested, full extension support, easy containerization.

---

## Data Flow

### Message Processing
1. User sends message via channel (Telegram/Discord/API)
2. Gateway receives and authenticates
3. Orchestrator loads graph state from checkpoint
4. Graph executes nodes (tools, memory, LLM calls)
5. Results flow back through gateway to user
6. State checkpointed for next message

### Sandbox Interaction
1. Orchestrator determines tool needed (browser/IDE)
2. Sandbox manager allocates container from pool
3. Action executed in isolated environment
4. Results (screenshot, code changes) returned to orchestrator
5. Container recycled or destroyed

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 20+, TypeScript 5.x |
| Package Manager | pnpm 9.x |
| Build | tsup, vitest |
| Database | PostgreSQL 16 + pgvector |
| ORM | Drizzle |
| Orchestration | LangGraph |
| LLM | Ollama (local), OpenAI/Anthropic (cloud) |
| Browser | Playwright + browser-use |
| IDE | code-server |
| Containers | Docker, dockerode |
| Auth | Privy, Wagmi, viem |
| API | Express 4.x |

---

## Scalability Considerations

### Horizontal Scaling
- Gateway: Stateless, load-balanced
- Orchestrator: Stateful via checkpoints, can scale with sharding
- Memory: PostgreSQL replicas for reads
- Sandbox: Container pool per node, Kubernetes later

### Vertical Limits
- Single agent context: 32K tokens (qwen2.5:72b)
- Memory search: Top-K retrieval, summarization for large histories
- Browser session: 30-second timeout per action
- IDE workspace: 1GB disk quota per agent

---

## Integration Points

### OpenClaw (Existing)
- Config: `~/.openclaw/openclaw.json`
- Plugins: `~/.openclaw/plugins/`
- Skills: `~/.openclaw/skills/`
- Sessions: `~/.openclaw/agents/*/sessions/`

### OpenCode (Existing)
- Config: `~/.opencode/`
- SDK: `createOpencodeServer`, `createOpencodeClient`

### New Packages
- Import from `@cnidarian/core`
- Publish to npm (private registry or public)
