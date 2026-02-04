# Technical Debt Assessment & Integration Plan

**Created**: 2026-02-03
**Status**: Active Planning
**Owner**: Sprint Planning Team

---

## Executive Summary

The Cnidarian project has solid foundational packages (445+ tests passing) but is missing critical integration layers that connect the pieces into a cohesive product. The dashboard is a shell without real functionality, the CLI is standalone, and the Web3/auth layer hasn't been started.

### Current State vs Vision

| Capability | Current State | Target State |
|------------|---------------|--------------|
| **Chat Interface** | None (CLI only) | Full web chat with tool integration |
| **Agent Management** | Buttons non-functional | Full CRUD connected to API |
| **Browser Automation** | Mock mode, isolated | Real Playwright, orchestrator-integrated |
| **IDE Integration** | File ops only | Full code-server with git ops |
| **Authentication** | None | Privy social + wallet login |
| **On-chain Registry** | None | Smart contract with social verification |
| **MCP Integration** | None | Memory bank, knowledge graph, tools |
| **Multi-channel** | Stubs only | Telegram, Discord, WhatsApp live |
| **Key Management** | None | Per-agent secure key storage |

---

## Critical Integration Gaps

### Gap 1: Dashboard ↔ API Disconnection

**Problem**: The dashboard UI has buttons and forms that don't do anything. No API calls are made.

**Impact**: Users can't actually create or manage agents.

**Fix Required**:
- Add TanStack Query for data fetching
- Connect forms to API endpoints
- Add real-time updates via WebSocket
- Implement proper error handling and loading states

**Effort**: 5-8 story points

---

### Gap 2: Missing Chat Interface

**Problem**: No way to chat with agents from the web interface. Only CLI exists.

**Impact**: Core functionality missing.

**Fix Required**:
- Build chat component with message history
- Connect to `/api/agents/:id/message` endpoint
- Add WebSocket streaming for real-time responses
- Support tool call visualization
- Support file/image uploads
- Display tool results inline

**Effort**: 13-15 story points

---

### Gap 3: Browser Not Integrated with Orchestrator

**Problem**: Browser package works in isolation but isn't a tool the agent can call.

**Impact**: Agents can't browse the web.

**Fix Required**:
- Create browser tool definitions for ToolRegistry
- Add screenshot analysis (vision model integration)
- Implement proper header management for auth
- Add session persistence for multi-step workflows
- Create orchestrator nodes for browser actions

**Effort**: 8-10 story points

---

### Gap 4: IDE Not Integrated with Orchestrator

**Problem**: IDE package works in isolation but isn't usable by agents.

**Impact**: Agents can't write/edit code.

**Fix Required**:
- Create IDE tool definitions for ToolRegistry
- Add git operations (clone, commit, push, PR)
- Implement code-server embedding in dashboard
- Add project scaffolding capabilities
- Connect to GitHub API for repo management

**Effort**: 10-13 story points

---

### Gap 5: No Authentication Layer

**Problem**: Privy/Wagmi integration hasn't been started. No auth at all.

**Impact**: Anyone can access everything. No accountability.

**Fix Required**:
- Integrate Privy SDK (social + wallet login)
- Build auth middleware for API
- Implement session management
- Add role-based access control
- Connect agent ownership to user identity

**Effort**: 13-15 story points

---

### Gap 6: No On-chain Agent Registry

**Problem**: Smart contract not written. No Web3 accountability.

**Impact**: No verifiable agent ownership, no on-chain audit trail.

**Fix Required**:
- Write AgentRegistry.sol smart contract
- Deploy to Base Sepolia (then mainnet)
- Create Wagmi hooks for contract interaction
- Implement action recording (audit trail)
- Add social verification linking (Twitter, GitHub, etc.)

**Effort**: 15-18 story points

---

### Gap 7: No MCP Integration

**Problem**: No Model Context Protocol servers connected.

**Impact**: Agents lack persistent memory, knowledge graphs, enhanced tools.

**Fix Required**:
- Integrate memory-bank-mcp for project memory
- Add MemoryMesh for knowledge graphs
- Connect existing memory package to MCP interface
- Build MCP tool discovery and registration
- Add configuration UI for MCP servers

**Effort**: 8-10 story points

---

### Gap 8: Channel Adapters Are Stubs

**Problem**: Telegram, Discord, WhatsApp adapters exist as interfaces only.

**Impact**: Can't actually connect to messaging platforms.

**Fix Required**:
- Implement Telegram adapter with Bot API
- Implement Discord adapter with discord.js
- Implement WhatsApp adapter (Meta Business API)
- Add webhook handling for incoming messages
- Route to orchestrator via gateway bridge

**Effort**: 13-15 story points

---

### Gap 9: No Secure Key Management

**Problem**: No way for users to store LLM API keys or service credentials.

**Impact**: Can't use external services, keys exposed.

**Fix Required**:
- Build encrypted key storage (AES-256)
- Create key management API endpoints
- Add per-agent key assignment
- Implement key rotation and revocation
- Add key testing/validation

**Effort**: 5-8 story points

---

### Gap 10: No DevOps Tooling

**Problem**: Agents can't deploy code, run CI/CD, manage infrastructure.

**Impact**: Can't complete the full software development lifecycle.

**Fix Required**:
- Add GitHub Actions integration
- Implement Vercel/Netlify deployment tools
- Add Docker build capabilities
- Create environment variable management
- Build deployment status monitoring

**Effort**: 10-13 story points

---

## Dependency Graph

```
┌─────────────────────────────────────────────────────────────────┐
│                      INTEGRATION DEPENDENCIES                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐                                               │
│  │ Gap 5: Auth  │←───────────────────────────────────────────┐  │
│  └──────┬───────┘                                            │  │
│         │                                                     │  │
│         ▼                                                     │  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐  │  │
│  │ Gap 6: Web3  │────▶│ Gap 9: Keys  │────▶│Gap 10: DevOps│  │  │
│  └──────────────┘     └──────────────┘     └──────────────┘  │  │
│                                                               │  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐  │  │
│  │ Gap 1: API   │────▶│ Gap 2: Chat  │────▶│ Gap 7: MCP   │  │  │
│  └──────┬───────┘     └──────────────┘     └──────────────┘  │  │
│         │                                                     │  │
│         ▼                                                     │  │
│  ┌──────────────┐     ┌──────────────┐                       │  │
│  │Gap 3: Browser│────▶│ Gap 4: IDE   │                       │  │
│  └──────────────┘     └──────────────┘                       │  │
│                                                               │  │
│  ┌──────────────┐                                            │  │
│  │Gap 8: Channels│─────────────────────────────────────────────┘  │
│  └──────────────┘                                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Total Effort Estimate

| Gap | Description | Points | Priority |
|-----|-------------|--------|----------|
| 1 | Dashboard ↔ API Connection | 5-8 | P0 |
| 2 | Chat Interface | 13-15 | P0 |
| 3 | Browser ↔ Orchestrator | 8-10 | P1 |
| 4 | IDE ↔ Orchestrator | 10-13 | P1 |
| 5 | Authentication Layer | 13-15 | P0 |
| 6 | On-chain Registry | 15-18 | P2 |
| 7 | MCP Integration | 8-10 | P2 |
| 8 | Channel Adapters | 13-15 | P1 |
| 9 | Key Management | 5-8 | P1 |
| 10 | DevOps Tooling | 10-13 | P3 |
| **Total** | | **100-125** | |

**Estimated Sprints**: 5-7 sprints (10-14 weeks)

---

## Recommended Sprint Sequence

### Sprint 07: Foundation Fixes (18 pts)
- Gap 1: Dashboard API connection (8 pts)
- Gap 9: Key management basics (5 pts)
- Gap 2: Chat interface skeleton (5 pts)

### Sprint 08: Core Chat & Auth (20 pts)
- Gap 2: Chat interface completion (10 pts)
- Gap 5: Privy auth integration (10 pts)

### Sprint 09: Browser & IDE Integration (18 pts)
- Gap 3: Browser as orchestrator tool (10 pts)
- Gap 4: IDE basic integration (8 pts)

### Sprint 10: Channels & IDE Completion (18 pts)
- Gap 4: IDE git operations (5 pts)
- Gap 8: Telegram + Discord adapters (13 pts)

### Sprint 11: Web3 & MCP (18 pts)
- Gap 6: Smart contract + Wagmi (10 pts)
- Gap 7: MCP memory integration (8 pts)

### Sprint 12: DevOps & Polish (18 pts)
- Gap 6: Social verification (5 pts)
- Gap 10: GitHub Actions + deployment (13 pts)

---

## References for Consistency

When implementing these fixes, always reference:

1. **Architecture**: `.sprint/ARCHITECTURE.md`
2. **Principles**: `.sprint/PRINCIPLES.md`
3. **Security**: `.sprint/SECURITY.md`
4. **TDD Guide**: `.sprint/TDD_GUIDE.md`
5. **User Stories**: `.sprint/user-stories/epic-*.md`
6. **Agent Framework**: `/AGENTS.md`, `/SOUL.md`, `/ETHICS.md`
7. **Memory Plan**: `.sauls_Bizdevs_desk/MEMORY_PLAN.md`
8. **Hardening Plan**: `.sauls_Bizdevs_desk/HARDENING_PLAN.md`

**Critical**: Do not skip TDD. Write tests first, then implement.

---

## Success Criteria

The integration is complete when:

1. [ ] User can sign up with Google/Twitter/wallet via Privy
2. [ ] User can create agents and see them in dashboard
3. [ ] User can chat with agents in web interface
4. [ ] Agents can browse web and return screenshots
5. [ ] Agents can write/edit code in IDE workspace
6. [ ] Agents are registered on-chain with social verification
7. [ ] Users can connect Telegram/Discord channels
8. [ ] Agents have access to persistent memory via MCP
9. [ ] Agents can deploy code to Vercel/GitHub
10. [ ] All credentials are encrypted and per-agent

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Privy API changes | Medium | High | Pin SDK version, monitor changelog |
| Smart contract bugs | Medium | Critical | Audit, testnet-first, formal verification |
| Browser fingerprinting | High | Medium | Rotate user agents, use proxy pools |
| Rate limiting by platforms | High | Medium | Implement backoff, respect limits |
| Key leakage | Low | Critical | HSM consideration, audit logging |
| Integration complexity | High | High | TDD, incremental releases |
