# Cnidarian Integration Roadmap

**Created**: 2026-02-03
**Version**: 2.0
**Status**: Active - Addresses Tech Debt from Sprints 01-06

---

## Vision Alignment

This roadmap integrates the three core systems into a unified platform:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         CNIDARIAN UNIFIED PLATFORM                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                    WEB DASHBOARD (apps/web)                      │   │
│   │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐        │   │
│   │  │  Chat  │ │ Agents │ │Browser │ │  IDE   │ │Settings│        │   │
│   │  │Interface│ │ Mgmt  │ │ Viewer │ │ Viewer │ │& Keys  │        │   │
│   │  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘        │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                     │
│   ┌────────────────────────────────┼────────────────────────────────┐   │
│   │                    CLI (packages/cli)                            │   │
│   │            Cnidarian REPL + OpenCode embedding                   │   │
│   └────────────────────────────────┼────────────────────────────────┘   │
│                                    │                                     │
│                    ┌───────────────┴────────────────┐                   │
│                    │     WebSocket + REST API       │                   │
│                    │      (packages/api)            │                   │
│                    └───────────────┬────────────────┘                   │
│                                    │                                     │
│   ┌────────────────────────────────┼────────────────────────────────┐   │
│   │                    GATEWAY (packages/gateway)                    │   │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │   │
│   │  │ Telegram │  │ Discord  │  │ WhatsApp │  │   API    │        │   │
│   │  │ Adapter  │  │ Adapter  │  │ Adapter  │  │ Adapter  │        │   │
│   │  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │   │
│   └────────────────────────────────┼────────────────────────────────┘   │
│                                    │                                     │
│   ┌────────────────────────────────┼────────────────────────────────┐   │
│   │               ORCHESTRATOR (packages/orchestrator)               │   │
│   │    ┌─────────────────────────────────────────────────────┐      │   │
│   │    │               LangGraph State Machine                │      │   │
│   │    │  Entry → Memory → LLM → Tools → Exit                 │      │   │
│   │    │         (with checkpointing)                         │      │   │
│   │    └─────────────────────────────────────────────────────┘      │   │
│   │                            │                                     │   │
│   │    ┌───────────────────────┼───────────────────────────┐        │   │
│   │    │              TOOL REGISTRY                         │        │   │
│   │    │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐      │        │   │
│   │    │  │Browser │ │  IDE   │ │ Memory │ │ DevOps │      │        │   │
│   │    │  │ Tools  │ │ Tools  │ │ Tools  │ │ Tools  │      │        │   │
│   │    │  └────────┘ └────────┘ └────────┘ └────────┘      │        │   │
│   │    └───────────────────────────────────────────────────┘        │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                                    │                                     │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐               │
│   │   BROWSER    │   │     IDE      │   │    MEMORY    │               │
│   │  Playwright  │   │ code-server  │   │  pgvector    │               │
│   │  + Vision    │   │  + Git ops   │   │  + MCP       │               │
│   └──────────────┘   └──────────────┘   └──────────────┘               │
│                                    │                                     │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                    AUTH & IDENTITY (packages/auth)               │   │
│   │  ┌─────────────┐   ┌─────────────┐   ┌─────────────────────┐    │   │
│   │  │    Privy    │   │   Wagmi     │   │  AgentRegistry.sol  │    │   │
│   │  │Social+Wallet│   │React Hooks  │   │  On-chain Identity  │    │   │
│   │  └─────────────┘   └─────────────┘   └─────────────────────┘    │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Sprint 07: Dashboard Connection & Chat Foundation

**Goal**: Make the dashboard functional with real API calls and build chat skeleton

**Duration**: Week 7
**Total Points**: 21

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-07-001 | Connect Dashboard to API | 5 | Frontend |
| US-07-002 | Chat Interface Component | 8 | Frontend |
| US-07-003 | Key Management API | 5 | Backend |
| US-07-004 | WebSocket Message Streaming | 3 | Backend |

### US-07-001: Connect Dashboard to API (5 pts)

**As a** user
**I want** the dashboard to show real data from the API
**So that** I can actually manage my agents

**Acceptance Criteria**:
- [ ] TanStack Query provider configured
- [ ] Agent list fetches from `GET /api/agents`
- [ ] Create agent form calls `POST /api/agents`
- [ ] Edit agent calls `PATCH /api/agents/:id`
- [ ] Delete agent calls `DELETE /api/agents/:id`
- [ ] Loading and error states implemented
- [ ] Optimistic updates for better UX

**Files to Create/Modify**:
```
apps/web/src/lib/api.ts           # API client
apps/web/src/hooks/useAgents.ts   # Agent data hooks
apps/web/src/app/agents/page.tsx  # Update with real data
apps/web/src/app/providers.tsx    # Add QueryClientProvider
```

---

### US-07-002: Chat Interface Component (8 pts)

**As a** user
**I want** to chat with my agents in the web interface
**So that** I can interact with them without using the CLI

**Acceptance Criteria**:
- [ ] Chat component with message history
- [ ] Message input with send button and Enter key
- [ ] User and assistant message styling
- [ ] Auto-scroll to latest message
- [ ] Typing indicator during generation
- [ ] Tool call display (collapsible)
- [ ] Error handling for failed messages
- [ ] Session persistence (continue conversation)

**Files to Create**:
```
apps/web/src/components/chat/
├── ChatContainer.tsx       # Main container
├── MessageList.tsx         # Message history
├── MessageInput.tsx        # Input field
├── Message.tsx             # Single message component
├── ToolCallDisplay.tsx     # Tool result visualization
└── TypingIndicator.tsx     # Loading animation
```

---

### US-07-003: Key Management API (5 pts)

**As a** user
**I want** to securely store my API keys
**So that** my agents can use external services

**Acceptance Criteria**:
- [ ] `POST /api/keys` - Add encrypted key
- [ ] `GET /api/keys` - List keys (masked)
- [ ] `DELETE /api/keys/:id` - Remove key
- [ ] `POST /api/keys/:id/test` - Validate key
- [ ] Keys encrypted with AES-256-GCM
- [ ] Key hint shows last 4 chars only
- [ ] Per-provider key storage (openai, anthropic, etc.)

**Database Schema**:
```typescript
export const apiKeys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull(),
  provider: text('provider').notNull(), // 'openai', 'anthropic', 'github', etc.
  keyEncrypted: text('key_encrypted').notNull(),
  keyHint: text('key_hint').notNull(), // '...xYz4'
  name: text('name'), // Optional friendly name
  createdAt: timestamp('created_at').defaultNow(),
});
```

---

### US-07-004: WebSocket Message Streaming (3 pts)

**As a** user
**I want** to see agent responses as they stream
**So that** I don't have to wait for complete responses

**Acceptance Criteria**:
- [ ] WebSocket endpoint at `/api/agents/:id/stream`
- [ ] Authentication via query param token
- [ ] Message types: `chunk`, `tool_call`, `tool_result`, `done`, `error`
- [ ] Heartbeat every 30 seconds
- [ ] Graceful reconnection on disconnect

**Message Protocol**:
```typescript
type WSMessage =
  | { type: 'chunk'; content: string }
  | { type: 'tool_call'; tool: string; args: object }
  | { type: 'tool_result'; tool: string; result: string }
  | { type: 'done'; sessionId: string; tokensUsed: number }
  | { type: 'error'; message: string }
  | { type: 'ping' };
```

---

## Sprint 08: Authentication & Chat Completion

**Goal**: Add Privy authentication and complete chat functionality

**Duration**: Week 8
**Total Points**: 23

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-08-001 | Privy SDK Integration | 8 | Auth |
| US-08-002 | Auth Middleware | 5 | Backend |
| US-08-003 | Chat File/Image Upload | 5 | Frontend |
| US-08-004 | Session History View | 5 | Frontend |

### US-08-001: Privy SDK Integration (8 pts)

**As a** user
**I want** to sign in with Google, Twitter, or my wallet
**So that** my identity is verified and portable

**Acceptance Criteria**:
- [ ] Privy React SDK installed and configured
- [ ] Login button with social options (Google, Twitter, Discord, GitHub)
- [ ] Wallet connect option (MetaMask, WalletConnect)
- [ ] Embedded wallet creation for new users
- [ ] Session persistence across page refreshes
- [ ] Logout functionality
- [ ] User profile display (avatar, name)

**Files to Create**:
```
packages/auth/
├── src/
│   ├── privy.ts          # Privy client setup
│   ├── hooks.ts          # useUser, useLogin, useLogout
│   ├── middleware.ts     # Express middleware
│   └── types.ts          # Auth types
apps/web/src/components/auth/
├── LoginButton.tsx
├── UserMenu.tsx
└── AuthGuard.tsx
```

---

### US-08-002: Auth Middleware (5 pts)

**As a** developer
**I want** protected API routes
**So that** only authenticated users can access their data

**Acceptance Criteria**:
- [ ] `requireAuth` middleware validates Privy JWT
- [ ] `requireOwner(agentId)` checks agent ownership
- [ ] User ID attached to request context
- [ ] 401 response for invalid/missing token
- [ ] 403 response for unauthorized access
- [ ] Token refresh handling

---

### US-08-003: Chat File/Image Upload (5 pts)

**As a** user
**I want** to upload files and images to the chat
**So that** my agent can analyze them

**Acceptance Criteria**:
- [ ] Drag-and-drop file upload
- [ ] Click to upload button
- [ ] Image preview before send
- [ ] File type validation (images, PDFs, text)
- [ ] Size limit enforcement (10MB)
- [ ] Upload progress indicator
- [ ] Files stored temporarily for agent processing

---

### US-08-004: Session History View (5 pts)

**As a** user
**I want** to see my past conversations
**So that** I can continue or reference them

**Acceptance Criteria**:
- [ ] Session list sidebar
- [ ] Search within sessions
- [ ] Click to load session
- [ ] Session metadata (date, message count)
- [ ] Delete session option
- [ ] Export as markdown

---

## Sprint 09: Browser Integration

**Goal**: Make browser automation available to agents via orchestrator

**Duration**: Week 9
**Total Points**: 21

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-09-001 | Browser Tool Definitions | 5 | Orchestrator |
| US-09-002 | Screenshot Analysis | 8 | Orchestrator |
| US-09-003 | Browser Session Viewer | 5 | Frontend |
| US-09-004 | Header & Cookie Management | 3 | Browser |

### US-09-001: Browser Tool Definitions (5 pts)

**As an** agent
**I want** browser tools in the tool registry
**So that** I can browse the web during conversations

**Tools to Register**:
```typescript
// Navigate and screenshot
browser_navigate: { url: string } -> { screenshot: base64, title: string }

// Click element
browser_click: { selector: string } -> { success: boolean }

// Type text
browser_type: { selector: string, text: string } -> { success: boolean }

// Extract content
browser_extract: { type: 'text' | 'links' | 'forms' } -> { content: any }

// Take screenshot
browser_screenshot: {} -> { image: base64, url: string }
```

---

### US-09-002: Screenshot Analysis (8 pts)

**As an** agent
**I want** to analyze screenshots with a vision model
**So that** I can understand web pages visually

**Acceptance Criteria**:
- [ ] Screenshot passed to vision-capable model
- [ ] Model describes page content
- [ ] Model identifies actionable elements
- [ ] Model suggests next action
- [ ] Fallback to DOM extraction if vision fails
- [ ] Configurable vision model (GPT-4V, Claude, etc.)

---

### US-09-003: Browser Session Viewer (5 pts)

**As a** user
**I want** to see what my agent is browsing
**So that** I can monitor its web activity

**Acceptance Criteria**:
- [ ] Live screenshot display (1-2 FPS)
- [ ] Current URL bar
- [ ] Navigation history
- [ ] Action log
- [ ] Manual navigation input
- [ ] Session list

---

### US-09-004: Header & Cookie Management (3 pts)

**As an** agent
**I want** to manage browser headers and cookies
**So that** I can authenticate with websites

**Acceptance Criteria**:
- [ ] Set custom User-Agent per session
- [ ] Save/restore cookies between sessions
- [ ] Add authorization headers
- [ ] Handle CAPTCHA detection (flag for human)

---

## Sprint 10: IDE Integration

**Goal**: Make IDE operations available to agents

**Duration**: Week 10
**Total Points**: 21

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-10-001 | IDE Tool Definitions | 5 | Orchestrator |
| US-10-002 | Git Operations | 8 | IDE |
| US-10-003 | IDE Workspace Viewer | 5 | Frontend |
| US-10-004 | Code Execution Sandbox | 3 | IDE |

### US-10-001: IDE Tool Definitions (5 pts)

**Tools to Register**:
```typescript
// File operations
ide_read_file: { path: string } -> { content: string }
ide_write_file: { path: string, content: string } -> { success: boolean }
ide_list_files: { directory: string } -> { files: string[] }

// Terminal
ide_run_command: { command: string } -> { stdout: string, stderr: string, exitCode: number }

// Git
ide_git_status: {} -> { changes: { file: string, status: string }[] }
ide_git_commit: { message: string, files: string[] } -> { hash: string }
ide_git_push: {} -> { success: boolean }
```

---

### US-10-002: Git Operations (8 pts)

**As an** agent
**I want** to perform git operations
**So that** I can manage code repositories

**Acceptance Criteria**:
- [ ] Clone repository
- [ ] Create branch
- [ ] Stage files
- [ ] Commit with message
- [ ] Push to remote
- [ ] Create pull request (via GitHub API)
- [ ] Handle merge conflicts (flag for human)

---

### US-10-003: IDE Workspace Viewer (5 pts)

**As a** user
**I want** to see my agent's IDE workspace
**So that** I can review the code it writes

**Acceptance Criteria**:
- [ ] Embedded code-server iframe
- [ ] File tree sidebar
- [ ] File diff viewer
- [ ] Terminal output
- [ ] Git status panel

---

### US-10-004: Code Execution Sandbox (3 pts)

**As an** agent
**I want** to run code in a safe sandbox
**So that** I can test my implementations

**Acceptance Criteria**:
- [ ] Node.js execution
- [ ] Python execution
- [ ] Output capture
- [ ] Timeout enforcement
- [ ] Resource limits

---

## Sprint 11: Channel Adapters & MCP

**Goal**: Connect real messaging platforms and MCP servers

**Duration**: Week 11
**Total Points**: 21

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-11-001 | Telegram Adapter | 5 | Gateway |
| US-11-002 | Discord Adapter | 5 | Gateway |
| US-11-003 | MCP Memory Integration | 8 | Memory |
| US-11-004 | Channel Configuration UI | 3 | Frontend |

---

## Sprint 12: On-chain Registry

**Goal**: Deploy smart contract and connect social verification

**Duration**: Week 12
**Total Points**: 21

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-12-001 | AgentRegistry Smart Contract | 8 | Web3 |
| US-12-002 | Wagmi Contract Hooks | 5 | Web3 |
| US-12-003 | Social Verification Linking | 5 | Auth |
| US-12-004 | On-chain Profile Display | 3 | Frontend |

### US-12-001: AgentRegistry Smart Contract (8 pts)

**Contract Interface**:
```solidity
interface IAgentRegistry {
    struct Agent {
        address owner;
        string metadataUri;  // IPFS link to agent config
        uint256 reputation;
        uint256 createdAt;
        bool active;
    }

    struct SocialLink {
        string platform;     // 'twitter', 'github', 'linkedin'
        string handle;
        bytes32 proofHash;   // Hash of verification proof
        bool verified;
    }

    function registerAgent(string calldata agentId, string calldata metadataUri) external;
    function updateAgent(string calldata agentId, string calldata metadataUri) external;
    function deactivateAgent(string calldata agentId) external;
    function getAgent(string calldata agentId) external view returns (Agent memory);

    function linkSocial(string calldata agentId, string calldata platform, string calldata handle, bytes calldata proof) external;
    function getSocialLinks(string calldata agentId) external view returns (SocialLink[] memory);

    function recordAction(string calldata agentId, bytes32 actionHash) external;
    function getActionCount(string calldata agentId) external view returns (uint256);

    event AgentRegistered(string indexed agentId, address indexed owner, string metadataUri);
    event SocialLinked(string indexed agentId, string platform, string handle);
    event ActionRecorded(string indexed agentId, bytes32 actionHash, uint256 timestamp);
}
```

---

## Sprint 13: DevOps Integration

**Goal**: Enable agents to deploy code and manage infrastructure

**Duration**: Week 13
**Total Points**: 18

### Stories

| ID | Title | Points | Owner |
|----|-------|--------|-------|
| US-13-001 | GitHub Actions Integration | 5 | DevOps |
| US-13-002 | Vercel Deployment Tool | 5 | DevOps |
| US-13-003 | Environment Variable Management | 5 | DevOps |
| US-13-004 | Deployment Status Dashboard | 3 | Frontend |

---

## Reference Documents

### Always Check Before Implementation

1. **Architecture Decisions**: `.sprint/ARCHITECTURE.md`
2. **Design Principles**: `.sprint/PRINCIPLES.md`
3. **Security Model**: `.sprint/SECURITY.md`
4. **TDD Workflow**: `.sprint/TDD_GUIDE.md`
5. **Tech Debt Register**: `.sprint/TECH_DEBT.md`

### Agent Framework Context

1. **Agent Operations**: `/AGENTS.md`
2. **Agent Identity**: `/SOUL.md`
3. **Ethical Guidelines**: `/ETHICS.md`
4. **User Context**: `/USER.md`
5. **Persona Specs**: `/agents/*/README.md`

### Operational Planning

1. **Memory Architecture**: `.sauls_Bizdevs_desk/MEMORY_PLAN.md`
2. **Security Hardening**: `.sauls_Bizdevs_desk/HARDENING_PLAN.md`
3. **Workflow Templates**: `.sauls_Bizdevs_desk/templates/`

---

## Definition of Done

Each sprint is complete when:

1. [ ] All acceptance criteria met
2. [ ] Tests written FIRST (Red-Green-Refactor)
3. [ ] Code reviewed
4. [ ] Documentation updated
5. [ ] WPC entries created in `.sprint/wpc/`
6. [ ] CLAUDE.md updated with status
7. [ ] Integration tests passing
8. [ ] No new tech debt introduced (or documented)

---

## Critical Path

```
Sprint 07 (Dashboard + Chat) → Sprint 08 (Auth) → Sprint 09 (Browser)
                                      ↓
                               Sprint 12 (On-chain)
                                      ↓
                               Sprint 10 (IDE) → Sprint 13 (DevOps)
                                      ↓
                               Sprint 11 (Channels + MCP)
```

**Minimum Viable Product**: Sprints 07 + 08 = Dashboard with real API + Auth
**Full Agent Loop**: + Sprints 09 + 10 = Browser + IDE integration
**Production Ready**: + Sprints 11 + 12 + 13 = Channels + Web3 + DevOps
