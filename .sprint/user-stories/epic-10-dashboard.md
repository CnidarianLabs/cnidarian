# Epic 10: Dashboard UI

**Goal**: React-based admin dashboard for agent configuration, monitoring, and sandbox access.

---

## User Stories

### US-10-001: Dashboard Shell and Navigation (3 pts)
**As a** user
**I want** a clean, responsive dashboard layout
**So that** I can navigate between different features easily

**Acceptance Criteria**:
- [ ] Responsive sidebar navigation (collapsible on mobile)
- [ ] Dark/light theme toggle
- [ ] Breadcrumb navigation
- [ ] User avatar and settings dropdown
- [ ] Loading states and error boundaries
- [ ] Toast notification system

---

### US-10-002: Agent Management Dashboard (5 pts)
**As a** user
**I want** to create, view, edit, and delete agents
**So that** I can manage my AI agents without coding

**Acceptance Criteria**:
- [ ] Agent list with cards showing name, persona, status
- [ ] Create agent modal with name, persona dropdown, model selection
- [ ] Edit agent page with all configuration options
- [ ] Delete confirmation dialog
- [ ] Agent status indicator (active/idle/error)
- [ ] Quick actions: start/stop agent

---

### US-10-003: System Prompt Editor (5 pts)
**As a** user
**I want** a visual editor for agent system prompts
**So that** I can craft agent personalities without knowing prompt engineering

**Acceptance Criteria**:
- [ ] Monaco editor with syntax highlighting
- [ ] Template selector with pre-built prompts (personas)
- [ ] Variable insertion ({{agent_name}}, {{context}}, etc.)
- [ ] Preview mode showing rendered prompt
- [ ] Auto-save with visual indicator
- [ ] Import/export prompts

---

### US-10-004: API Key Management (5 pts)
**As a** user
**I want** to securely store and manage LLM provider API keys
**So that** my agents can access different AI models

**Acceptance Criteria**:
- [ ] Add/remove API keys for providers (OpenAI, Anthropic, Ollama)
- [ ] Keys masked in UI (show last 4 characters)
- [ ] Test key validity button
- [ ] Per-agent key assignment (override default)
- [ ] Secure server-side storage (AES-256 encrypted)

---

### US-10-005: Memory Browser (5 pts)
**As a** user
**I want** to browse, search, and manage agent memories
**So that** I can understand what my agents remember

**Acceptance Criteria**:
- [ ] Memory list with tier filter (short_term, episodic, semantic)
- [ ] Semantic search with query input
- [ ] Memory detail view showing content and metadata
- [ ] Manual memory creation
- [ ] Delete/promote memory actions

---

### US-10-006: Browser Session Viewer (8 pts)
**As a** user
**I want** to see what my agent is doing in the browser
**So that** I can monitor web browsing activities

**Acceptance Criteria**:
- [ ] Live screenshot stream (1-2 FPS via WebSocket)
- [ ] URL bar showing current page
- [ ] Navigation history breadcrumb
- [ ] Action log (clicked, typed, navigated)
- [ ] Manual override controls (navigate to URL, take screenshot)
- [ ] Session list with status

---

### US-10-007: IDE Workspace Viewer (5 pts)
**As a** user
**I want** to access the agent's IDE workspace
**So that** I can see and edit code alongside my agent

**Acceptance Criteria**:
- [ ] Embedded code-server iframe
- [ ] Workspace selector dropdown
- [ ] File tree sidebar (read from API)
- [ ] Quick file preview (without full IDE)
- [ ] Terminal output viewer
- [ ] Git status panel

---

### US-10-008: Session History & Checkpoints (5 pts)
**As a** user
**I want** to view past conversations and restore checkpoints
**So that** I can review agent activity and recover from issues

**Acceptance Criteria**:
- [ ] Session list with timestamps and channels
- [ ] Conversation thread view (user/assistant messages)
- [ ] Checkpoint list per session
- [ ] Restore checkpoint action
- [ ] Export conversation as markdown/JSON
- [ ] Search within sessions

---

## Dependencies

- Epic 06 (API) for backend endpoints
- Epic 05 (Auth) for authentication

## Estimated Effort

| Story | Points | Sprint |
|-------|--------|--------|
| US-10-001 | 3 | Sprint 06 |
| US-10-002 | 5 | Sprint 07 |
| US-10-003 | 5 | Sprint 07 |
| US-10-004 | 5 | Sprint 08 |
| US-10-005 | 5 | Sprint 08 |
| US-10-006 | 8 | Sprint 09 |
| US-10-007 | 5 | Sprint 10 |
| US-10-008 | 5 | Sprint 10 |
| **Total** | **41** | |

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS + shadcn/ui |
| State (Server) | TanStack Query v5 |
| State (Client) | Zustand |
| Forms | React Hook Form + Zod |
| Editor | Monaco Editor |
