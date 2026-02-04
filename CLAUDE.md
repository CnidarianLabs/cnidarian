# CLAUDE.md - Project Context for AI Assistants

This file provides context for AI coding assistants working on this project.

---

## Project: Cnidarian (formerly Jellyfish)

**Status**: Sprint 13 COMPLETE - Hardening Phase Starting
**Total Tests**: 1203 passing (Vitest: 1169, Foundry: 34)
  - Foundry: 34 (AgentRegistry contract)
  - Vitest: Core: 18, Memory: 53, Orchestrator: 214 (incl. GitHub: 26, Vercel: 19), Gateway: 86 (incl. WhatsApp: 29), IDE: 104, Browser: 144, API: 238 (incl. Env: 56, MCP: 26), Scaffold: 29, Web: ~30
**Documentation**: 35 GitBook pages in /docs
**Last Updated**: 2026-02-03

### IMPORTANT: Rebranding in Progress

The project is being rebranded from **Jellyfish** to **Cnidarian**:
- Package scope: `@cnidarian/*` → `@cnidarian/*`
- CLI: `jellyfish` → `cnidarian`
- Domains: cnidarian.org, docs.cnidarian.org, cnidarian.cloud
- GitHub: saulbuilds/cnidarian

See `.sprint/HARDENING_PLAN.md` for complete details.

### What is Cnidarian?

Cnidarian is a unified AI agent distribution combining:
- OpenClaw messaging gateway (Telegram, Discord, WhatsApp)
- LangGraph orchestration with checkpointing
- PostgreSQL + pgvector memory
- Sandboxed browser (Playwright) and IDE (code-server)
- Web3 auth via Privy + Wagmi
- On-chain agent registry for accountability

### Vision

> AI tooling that flows naturally, adapts to any environment, and connects everything.

---

## Key Documents

### Planning & Architecture
| Document | Location | Purpose |
|----------|----------|---------|
| Master Plan | `~/.claude/plans/agile-painting-pixel.md` | Full implementation plan |
| Architecture | `.sprint/ARCHITECTURE.md` | Technical decisions |
| Principles | `.sprint/PRINCIPLES.md` | Design guidelines |
| Security | `.sprint/SECURITY.md` | Threat model |
| TDD Guide | `.sprint/TDD_GUIDE.md` | Testing workflow |

### Agent Framework
| Document | Location | Purpose |
|----------|----------|---------|
| AGENTS.md | `/AGENTS.md` | Operational framework |
| SOUL.md | `/SOUL.md` | Agent identity |
| ETHICS.md | `/ETHICS.md` | Ethical guidelines |
| USER.md | `/USER.md` | User context |

### Sprint Management
| Folder | Purpose |
|--------|---------|
| `.sprint/user-stories/` | All user stories by epic |
| `.sprint/wps/` | Work Package Sprints (planned) |
| `.sprint/wpa/` | Work Package Actions (in progress) |
| `.sprint/wpc/` | Work Package Completions (done) |

---

## Completed Sprints

### Sprint 01: Foundation (10/10 pts) ✓
**Location**: `.sprint/wps/sprint-01-foundation/`

| ID | Title | Status |
|----|-------|--------|
| US-01-001 | Initialize Monorepo | **DONE** |
| US-01-002 | Create Core Package | **DONE** |
| US-01-003 | Configure Build Tooling | **DONE** |
| US-01-004 | Configure Testing Framework | **DONE** |
| US-01-005 | Migrate Existing Files | **DONE** |

### Sprint 02: Memory Service (9/9 pts) ✓
**Location**: `.sprint/wps/sprint-02-memory/`

| ID | Title | Status |
|----|-------|--------|
| US-02-001 | Database Schema | **DONE** |
| US-02-002 | Memory Storage | **DONE** |
| US-02-003 | Similarity Search | **DONE** |

### Sprint 03: Orchestrator (16/16 pts) ✓
**Location**: `.sprint/wps/sprint-03-orchestrator/`

| ID | Title | Status |
|----|-------|--------|
| US-03-001 | Base Agent Graph | **DONE** |
| US-03-002 | Tool Execution Node | **DONE** |
| US-03-004 | LLM Generation Node | **DONE** |

### Sprint 04: Gateway Integration (16/16 pts) ✓
**Location**: `.sprint/wps/sprint-04-gateway/`
**Tests**: 57 passing

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-04-001 | OpenClaw Bridge | 5 | **DONE** |
| US-04-002 | Session Lifecycle | 5 | **DONE** |
| US-03-007 | Checkpoint Integration | 3 | **DONE** |
| US-04-005 | Error Handling | 3 | **DONE** |

### Sprint 05: Sandbox Environment (29/29 pts) ✓
**Location**: `.sprint/wps/sprint-05-sandbox/`
**Tests**: 248 passing (IDE: 104, Browser: 144)

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-08-001 | Workspace Management | 5 | **DONE** |
| US-08-002 | File Operations | 3 | **DONE** |
| US-08-003 | Terminal Execution | 5 | **DONE** |
| US-07-001 | Browser Session Management | 5 | **DONE** |
| US-07-002 | Navigation and Screenshots | 3 | **DONE** |
| US-07-003 | DOM Extraction | 5 | **DONE** |
| US-07-004 | User Interactions | 3 | **DONE** |

### Sprint 06: API Foundation (13/13 pts) ✓
**Location**: `.sprint/wps/sprint-06-api-foundation/`
**Tests**: 47 passing

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-06-001 | Express Server Setup | 2 | **DONE** |
| US-06-002 | Agent CRUD Endpoints | 5 | **DONE** |
| US-06-003 | Message Endpoint | 3 | **DONE** |
| US-10-001 | Dashboard Shell | 3 | **DONE** |

### Sprint 07: Dashboard & Chat Integration (21/21 pts) ✓
**Location**: `.sprint/wps/sprint-07-dashboard-chat/`
**Tests**: 71 API tests + 23+ web tests

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-07-001 | Connect Dashboard to API | 5 | **DONE** |
| US-07-002 | Chat Interface Component | 8 | **DONE** |
| US-07-003 | Key Management API | 5 | **DONE** |
| US-07-004 | WebSocket Message Streaming | 3 | **DONE** |

### Sprint 08: Auth & Channels (23/23 pts) ✓
**Location**: `.sprint/wps/sprint-08-auth-channels/`
**Tests**: 121 API tests + 55 Web tests + 120 Gateway tests

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-08-001 | Privy SDK Integration | 5 | **DONE** |
| US-08-002 | Auth Middleware | 3 | **DONE** |
| US-08-003 | Session Management | 3 | **DONE** |
| US-08-004 | Telegram Adapter | 5 | **DONE** |
| US-08-005 | Discord Adapter | 5 | **DONE** |
| US-08-006 | Webhook Handler | 2 | **DONE** |

### Sprint 09: Browser Integration (18/18 pts) ✓
**Location**: `.sprint/wps/sprint-09-browser-integration/`
**Tests**: 206 Browser tests + 87 Orchestrator tool tests + 35 Browser API tests

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-09-001 | Browser Tool Definitions | 5 | **DONE** |
| US-09-002 | Screenshot Analysis | 5 | **DONE** |
| US-09-003 | Header Management | 3 | **DONE** |
| US-09-004 | Browser Dashboard Viewer | 5 | **DONE** |

### Sprint 10: IDE Integration (18/18 pts) ✓
**Location**: `.sprint/wps/sprint-10-ide-integration/`
**Tests**: 155 new tests (IDE Tools: 38, Git: 47, Scaffold: 29, Workspace API: 25, useWorkspace: 16)

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-10-001 | IDE Tool Definitions | 5 | **DONE** |
| US-10-002 | Git Operations | 5 | **DONE** |
| US-10-003 | Code-Server Embedding | 5 | **DONE** |
| US-10-004 | Project Scaffolding | 3 | **DONE** |

**US-10-003 Deliverables:**
- `packages/api/src/routes/workspaces.ts` - Workspace CRUD + code-server URL generation
- `apps/web/src/hooks/useWorkspace.ts` - Workspace and code-server URL hooks
- `apps/web/src/components/ide/ide-viewer.tsx` - Code-server iframe component
- Token-based authentication for code-server access
- File tree sidebar with directory navigation

### Sprint 11: Web3 Agent Registry (21/21 pts) ✓
**Location**: `.sprint/wps/sprint-11-web3-registry/`
**Tests**: 34 Foundry tests + verification UI components

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-11-001 | AgentRegistry Smart Contract | 5 | **DONE** |
| US-11-002 | Foundry Test Suite | 3 | **DONE** |
| US-11-003 | Wagmi v2 Hooks | 5 | **DONE** |
| US-11-004 | Verification Checklist Page | 5 | **DONE** |
| US-11-005 | Privy-to-Chain Bridge | 3 | **DONE** |

**Deliverables:**
- `contracts/src/AgentRegistry.sol` - Solidity contract for on-chain agent registry
- `contracts/test/AgentRegistry.t.sol` - Comprehensive Foundry test suite (34 tests)
- `packages/auth/` - @cnidarian/auth package with Wagmi v2 hooks
- `apps/web/src/app/verify/page.tsx` - Verification checklist page
- `apps/web/src/components/verify/` - VerificationCard, RegisterAgentButton, SyncVerificationsButton
- `apps/web/src/hooks/usePrivyToChain.ts` - Privy-to-chain bridge hook

### Sprint 12: MCP Integration & Memory Enhancement (15/15 pts) ✓
**Location**: `.sprint/wps/sprint-12-mcp-memory/`
**Tests**: 87 new tests (MCP Client: 32, Memory Bank: 29, MCP API: 26)

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-12-001 | MCP Client Setup | 5 | **DONE** |
| US-12-002 | Memory Bank MCP | 5 | **DONE** |
| US-12-003 | MCP Configuration UI | 5 | **DONE** |

**Deliverables:**
- `packages/orchestrator/src/mcp/client.ts` - MCPClient for connecting to MCP servers
- `packages/orchestrator/src/mcp/memory-bank.ts` - MemoryBank wrapper with high-level memory operations
- `packages/orchestrator/src/mcp/types.ts` - MCP type definitions with Zod schemas
- `packages/api/src/routes/mcp.ts` - REST API for MCP server management
- `apps/web/src/components/settings/` - MCP server configuration UI components
- MCP tools and resources discovery from connected servers
- Server connection lifecycle management with events

### Sprint 13: DevOps Tooling & Polish (18/18 pts) ✓
**Location**: `.sprint/wps/sprint-13-devops-polish/`
**Tests**: 130 new tests (GitHub: 26, Vercel: 19, Env: 56, WhatsApp: 29)
**Documentation**: 35 GitBook pages

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-13-001 | GitHub Actions Integration | 5 | **DONE** |
| US-13-002 | Vercel Deployment | 5 | **DONE** |
| US-13-003 | Environment Management | 3 | **DONE** |
| US-13-004 | WhatsApp Adapter | 3 | **DONE** |
| US-13-005 | Documentation Site (GitBook) | 2 | **DONE** |

**Deliverables:**
- `packages/orchestrator/src/tools/github-actions.ts` - 10 GitHub Actions tools + 6 workflow templates
- `packages/orchestrator/src/tools/vercel.ts` - 12 Vercel deployment tools
- `packages/api/src/services/environments.ts` - AES-256-GCM encrypted env var management
- `packages/api/src/routes/environments.ts` - Environment CRUD + .env export API
- `packages/gateway/src/adapters/whatsapp.ts` - WhatsApp Business API adapter
- `docs/` - GitBook documentation (35 pages)

---

## What's Built

### Packages
```
packages/
├── core/           # @cnidarian/core - Shared types (18 tests)
│   ├── src/types.ts      # Zod schemas: AgentConfig, Message, Memory, etc.
│   ├── src/templates.ts  # Template loading utility
│   └── templates/        # AGENTS.md, SOUL.md, ETHICS.md
│
├── memory/         # @cnidarian/memory - pgvector storage (53 tests)
│   ├── src/schema.ts     # Drizzle tables: memories, sessions, checkpoints
│   ├── src/client.ts     # MemoryClient: store, search, hybridSearch
│   ├── src/db.ts         # Database connection factory
│   ├── src/embedders/    # Ollama + Mock embedding providers
│   └── TEST_COVERAGE.md  # Coverage documentation
│
├── orchestrator/   # @cnidarian/orchestrator - LangGraph (271 tests)
│   ├── src/graph/        # AgentState, createBaseGraph
│   ├── src/nodes/        # entry, tools, llm, memory, exit
│   └── src/tools/        # ToolRegistry, Browser (16), Vision (5), IDE (9), Git (14), Scaffold (3)
│
├── gateway/        # @cnidarian/gateway - OpenClaw bridge (57 tests)
│   ├── src/bridge.ts     # GatewayBridge - connects channels to orchestrator
│   ├── src/session.ts    # SessionManager - per-user state management
│   ├── src/errors.ts     # Error classification and retry logic
│   └── src/adapters/     # Channel adapters (Telegram, Discord, Webhook)
│
├── ide/            # @cnidarian/ide - Sandboxed IDE (104 tests)
│   ├── src/workspace.ts  # WorkspaceManager - isolated filesystems
│   ├── src/files.ts      # File operations with path traversal protection
│   ├── src/terminal.ts   # Terminal with command allowlist
│   └── src/types.ts      # TypeScript interfaces
│
├── browser/        # @cnidarian/browser - Browser automation (144 tests)
│   ├── src/session.ts    # BrowserSessionManager - isolated contexts
│   ├── src/types.ts      # Navigation, screenshot, extraction types
│   └── tests/            # Session, navigation, extraction, interaction tests
│
├── auth/           # @cnidarian/auth - Web3 authentication (Wagmi v2 hooks)
│   ├── src/abi/          # AgentRegistry ABI
│   ├── src/hooks/        # useRegisterAgent, useMyAgents, useAddVerification, etc.
│   └── src/utils/        # proofHash generation utilities
│
└── api/            # @cnidarian/api - REST + WebSocket API (121 tests)
    ├── src/server.ts     # Express app factory with WebSocket
    ├── src/routes/       # agents.ts, messages.ts, keys.ts, sessions.ts, webhooks.ts
    ├── src/stores/       # In-memory stores (agents, keys, sessions)
    ├── src/middleware/   # Auth middleware (JWT validation)
    ├── src/websocket/    # WebSocket streaming handler
    ├── src/providers/    # Orchestrator provider interface
    └── tests/            # Health, agents, messages, keys, websocket, sessions, auth tests

apps/
└── web/            # Next.js 14 Dashboard (71 tests)
    ├── src/app/          # App Router pages (/agents, /chat, /settings, /verify)
    ├── src/components/   # Layout, agents, chat, auth, browser, ide, verify components
    │   ├── auth/         # PrivyProvider, LoginButton, UserMenu, AuthGuard
    │   ├── browser/      # BrowserViewer, CompactBrowserViewer
    │   ├── ide/          # IDEViewer, CompactIDEViewer (code-server iframe)
    │   └── verify/       # VerificationChecklist, VerificationCard, RegisterAgentButton
    ├── src/hooks/        # useAgents, useChat, useWebSocket, useAuth, useBrowser, useWorkspace, usePrivyToChain
    ├── src/stores/       # Zustand theme store
    └── src/lib/          # API client with TanStack Query + auth interceptors

contracts/              # Foundry smart contracts (34 tests)
├── src/
│   └── AgentRegistry.sol  # On-chain agent registry
├── test/
│   └── AgentRegistry.t.sol  # Comprehensive unit, fuzz, gas tests
└── foundry.toml        # Solidity 0.8.20, optimizer, Base Sepolia config
```

### Root Config
- `pnpm-workspace.yaml` - Monorepo config
- `package.json` - Root with dev dependencies
- `tsconfig.json` - Base TypeScript config
- `vitest.config.ts` - Test framework (445 tests total: 445 passing, 2 skipped)
- `docker-compose.yml` - PostgreSQL + pgvector for dev/test
- `.gitignore` - Git ignore rules
- `.env.example` - Environment template

---

## Hardening Roadmap (68 pts over 3 sprints)

**Critical Reference Documents:**
- Hardening Plan: `.sprint/HARDENING_PLAN.md`
- Tech Debt Assessment: `.sprint/TECH_DEBT.md`

### Sprint 14: Rebranding & Security (26/26 pts) ✓
**Location**: `.sprint/wps/sprint-14-rebranding-security/`

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-14-000 | Rebrand Jellyfish → Cnidarian | 8 | **DONE** |
| US-14-001 | Remove Hardcoded Secrets | 5 | **DONE** |
| US-14-002 | Replace XOR with AES-256-GCM | 5 | **DONE** |
| US-14-003 | SSL/TLS Database Configuration | 3 | **DONE** |
| US-14-004 | Secret Generation CLI | 3 | **DONE** |
| US-14-005 | Startup Validation | 2 | **DONE** |

**Key Changes:**
- All `@cnidarian/*` packages → `@cnidarian/*`
- CLI binary: `jellyfish` → `cnidarian`
- Config: `~/.jellyfish/` → `~/.cnidarian/`
- Remove all hardcoded secrets
- Implement proper AES-256-GCM encryption

### Sprint 15: SDK Packaging (23 pts) - NEXT
**Location**: `.sprint/wps/sprint-15-sdk-packaging/`

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-15-001 | NPM Publishing Preparation | 5 | PLANNED |
| US-15-002 | Meta SDK Package (@cnidarian/sdk) | 3 | PLANNED |
| US-15-003 | Python SDK - HTTP Client | 5 | PLANNED |
| US-15-004 | CLI Command Structure | 5 | PLANNED |
| US-15-005 | Database Auto-Detection | 5 | PLANNED |

**Key Features:**
- Publish to npm under @cnidarian/* scope
- Publish to PyPI as `cnidarian`
- CLI with commander.js: init, start, chat, agent, memory
- SQLite fallback when DATABASE_URL not set

### Sprint 16: Deployment & Docs (19 pts)
**Location**: `.sprint/wps/sprint-16-deployment/`

| ID | Title | Points | Status |
|----|-------|--------|--------|
| US-16-001 | Vercel Configuration | 3 | PLANNED |
| US-16-002 | Data Protection Audit | 3 | PLANNED |
| US-16-003 | Docker Compose Cleanup | 3 | PLANNED |
| US-16-004 | README Revision | 5 | PLANNED |
| US-16-005 | System Prompt Optimization | 2 | PLANNED |
| US-16-006 | CI/CD Pipeline | 3 | PLANNED |

**Key Features:**
- Vercel BYOD (users bring own database)
- Documentation at docs.cnidarian.org
- Cloud API at cnidarian.cloud

---

## Security Issues to Address

| File | Issue | Priority |
|------|-------|----------|
| `packages/api/src/stores/keys.ts` | Hardcoded encryption key | CRITICAL |
| `packages/api/src/routes/workspaces.ts` | Hardcoded token secret | CRITICAL |
| `packages/api/src/stores/keys.ts` | XOR encryption (weak) | CRITICAL |
| `packages/memory/src/db.ts` | Default DB password | HIGH |
| `docker-compose.yml` | Default secrets | HIGH |

---

## Development Workflow

### TDD (Red-Green-Refactor)
1. **RED**: Write failing test
2. **GREEN**: Minimal code to pass
3. **REFACTOR**: Clean up, keep tests green

### Commands
```bash
# Run all package tests (952 passing, 2 skipped)
pnpm test

# Run web app tests separately (71 passing)
pnpm --filter web test

# Run package-specific tests
pnpm --filter @cnidarian/orchestrator test
pnpm --filter @cnidarian/memory test:unit
pnpm --filter @cnidarian/gateway test
pnpm --filter @cnidarian/ide test
pnpm --filter @cnidarian/browser test
pnpm --filter @cnidarian/api test

# Run with test database (requires Docker)
docker-compose up -d postgres-test
pnpm --filter @cnidarian/memory test:integration

# Build all packages
pnpm build

# Build specific package
pnpm --filter @cnidarian/orchestrator build

# Start development servers
pnpm --filter @cnidarian/api dev     # API on port 3001
pnpm --filter web dev                 # Dashboard on port 3000

# Docker - Start services
docker-compose up -d                          # Core services (postgres, redis)
docker-compose --profile app up -d            # Add API and Web
docker-compose --profile sandbox up -d        # Add Browser and IDE services
docker-compose --profile observability up -d  # Add Prometheus and Grafana

# Check coverage
pnpm test -- --coverage
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 20+, TypeScript 5.x |
| Package Manager | pnpm 9.x |
| Build | tsup |
| Test | vitest |
| Database | PostgreSQL 16 + pgvector |
| ORM | Drizzle |
| Orchestration | LangGraph-style graphs |
| Gateway | eventemitter3 |
| IDE | @cnidarian/ide (built) |
| Browser | @cnidarian/browser (built, mock mode) |
| API | Express 4.x + Zod validation |
| Frontend | Next.js 14 + Tailwind CSS |
| State | Zustand |
| Auth | Privy SDK (integrated), Wagmi (planned) |

---

## Security Rules

- Never output API keys or tokens
- Use `trash` instead of `rm`
- Respect agent identity in SOUL.md
- Follow AGENTS.md security rules

---

## Quick Links

### Critical Planning Docs
- **Tech Debt**: `.sprint/TECH_DEBT.md` - 10 critical integration gaps
- **Integration Roadmap**: `.sprint/INTEGRATION_ROADMAP.md` - Full path to vision
- Master Plan: `~/.claude/plans/agile-painting-pixel.md`

### Completed Sprints (Sprints 01-10)
- Sprint 01: `.sprint/wps/sprint-01-foundation/`
- Sprint 02: `.sprint/wps/sprint-02-memory/`
- Sprint 03: `.sprint/wps/sprint-03-orchestrator/`
- Sprint 04: `.sprint/wps/sprint-04-gateway/`
- Sprint 05: `.sprint/wps/sprint-05-sandbox/`
- Sprint 06: `.sprint/wps/sprint-06-api-foundation/`
- Sprint 07: `.sprint/wps/sprint-07-dashboard-chat/`
- Sprint 08: `.sprint/wps/sprint-08-auth-channels/`
- Sprint 09: `.sprint/wps/sprint-09-browser-integration/`
- Sprint 10: `.sprint/wps/sprint-10-ide-integration/`

### Hardening Sprints (Sprints 14-16) - IN PROGRESS
- Sprint 14: `.sprint/wps/sprint-14-rebranding-security/` ✓ **COMPLETE**
- Sprint 15: `.sprint/wps/sprint-15-sdk-packaging/` ← **NEXT**
- Sprint 16: `.sprint/wps/sprint-16-deployment/`

### Other Resources
- Stories: `.sprint/user-stories/`
- Completions: `.sprint/wpc/` (40 user stories completed)
- Tests: Run `pnpm test` (1023 total: 952 packages + 71 web, 2 skipped)
- Memory Coverage: `packages/memory/TEST_COVERAGE.md`
