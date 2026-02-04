# Sprint 05: Sandbox Environment

**Duration**: Week 5
**Goal**: Build sandboxed browser and IDE packages for autonomous agent interaction

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 29 |
| Completed | 29 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### IDE Package (Epic 08) - COMPLETE ✓

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-08-001 | Workspace Management | 5 | 32 | **DONE** |
| US-08-002 | File Operations | 3 | 36 | **DONE** |
| US-08-003 | Terminal Execution | 5 | 36 | **DONE** |
| **Subtotal** | | **13** | **104** | **COMPLETE** |

### Browser Package (Epic 07) - COMPLETE ✓

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-07-001 | Browser Session Management | 5 | 28 | **DONE** |
| US-07-002 | Navigation and Screenshots | 3 | 29 | **DONE** |
| US-07-003 | DOM Extraction | 5 | 41 | **DONE** |
| US-07-004 | User Interactions | 3 | 46 | **DONE** |
| **Subtotal** | | **16** | **144** | **COMPLETE** |

---

## Definition of Done

### IDE Package ✓
- [x] All acceptance criteria met
- [x] Tests written and passing (104 tests via TDD)
- [x] IDE package with workspace isolation
- [x] Package builds without errors
- [x] Documentation updated (WPC entries created)

### Browser Package ✓
- [x] All acceptance criteria met
- [x] Tests written and passing (144 tests via TDD)
- [x] Browser package with mock Playwright integration
- [x] Package builds without errors
- [x] Documentation updated (WPC entries created)

---

## Technical Architecture

### Browser Package (@cnidarian/browser)
```
packages/browser/
├── src/
│   ├── index.ts           # Public exports
│   ├── session.ts         # BrowserSession class
│   ├── actions.ts         # Navigation, clicking, typing
│   ├── extract.ts         # Text, links, DOM extraction
│   └── types.ts           # TypeScript interfaces
├── tests/
│   ├── session.test.ts    # Session management tests
│   ├── actions.test.ts    # Interaction tests
│   └── extract.test.ts    # Extraction tests
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

### IDE Package (@cnidarian/ide)
```
packages/ide/
├── src/
│   ├── index.ts           # Public exports
│   ├── workspace.ts       # WorkspaceManager class
│   ├── files.ts           # File read/write/edit
│   ├── terminal.ts        # Command execution
│   └── types.ts           # TypeScript interfaces
├── tests/
│   ├── workspace.test.ts  # Workspace isolation tests
│   ├── files.test.ts      # File operations tests
│   └── terminal.test.ts   # Terminal tests
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

---

## Dependencies

### Browser Package
```bash
pnpm add playwright playwright-core
pnpm add -D @types/node
```

### IDE Package
```bash
pnpm add execa
pnpm add -D @types/node
```

---

## Key Design Decisions

### Browser Session Isolation
- Each session gets a unique browser context (not just a new page)
- Contexts are completely isolated: cookies, localStorage, history
- Sessions auto-cleanup on timeout or explicit destroy

### Workspace Isolation
- Each workspace uses a dedicated temp directory
- File operations restricted to workspace root
- No path traversal attacks (../../../etc/passwd)

### Terminal Security
- Command allowlist enforced
- Timeout on all commands
- Output captured and returned, not streamed to shell

---

## TDD Workflow

For each story:

1. **RED**: Write failing tests that define expected behavior
2. **GREEN**: Write minimal code to make tests pass
3. **REFACTOR**: Clean up while keeping tests green
4. **DOCUMENT**: Create WPA entry during work, WPC on completion

---

## Story Details

### US-07-001: Browser Session Management
Create isolated Playwright browser contexts per agent.

**Key Methods**:
- `createSession(agentId, options?)` - Spawn browser context
- `getSession(sessionId)` - Retrieve existing session
- `destroySession(sessionId)` - Clean up session
- Session auto-timeout after inactivity

### US-07-002: Navigation and Screenshots
Navigate to URLs and capture visual state.

**Key Methods**:
- `navigate(url, options?)` - Go to URL, wait for load
- `screenshot(options?)` - Capture viewport or full page
- `currentUrl()` - Get current page URL

### US-07-003: DOM Extraction
Extract structured content from pages for LLM consumption.

**Key Methods**:
- `extractText()` - Get all visible text
- `extractLinks()` - Get all links with text and href
- `extractForms()` - Get form fields and their state
- `extractStructure(options?)` - Simplified DOM tree

### US-07-004: User Interactions
Interact with page elements.

**Key Methods**:
- `click(selector)` - Click element
- `type(selector, text)` - Type into input
- `select(selector, value)` - Select dropdown option
- `scroll(direction, amount)` - Scroll page

### US-08-001: Workspace Management
Create isolated filesystems per agent project.

**Key Methods**:
- `createWorkspace(agentId, name)` - Create workspace
- `getWorkspace(workspaceId)` - Retrieve workspace
- `destroyWorkspace(workspaceId)` - Clean up
- `listWorkspaces(agentId)` - List agent's workspaces

### US-08-002: File Operations
Read, write, and edit files within workspace.

**Key Methods**:
- `readFile(path)` - Read file contents
- `writeFile(path, content)` - Write/overwrite file
- `editFile(path, changes)` - Apply edits (diff-based)
- `deleteFile(path)` - Move to trash
- `listFiles(directory)` - List directory contents

### US-08-003: Terminal Execution
Run commands in controlled environment.

**Key Methods**:
- `runCommand(command, options?)` - Execute command
- `isCommandAllowed(command)` - Check against allowlist
- Timeout and output capture built-in

---

## Blockers

*None identified yet*

---

## IDE Package Retrospective

### What went well?
- TDD approach caught edge cases early (path traversal, command injection)
- Comprehensive test coverage: 104 tests covering all scenarios
- Security-first design with allowlist/blocklist for commands
- Clear separation: WorkspaceManager → FileOps → Terminal

### What could improve?
- Terminal process group killing needed iteration to work correctly
- Could add more specific error types for different failure modes

### Deliverables Completed
| File | Purpose |
|------|---------|
| `packages/ide/src/workspace.ts` | WorkspaceManager class |
| `packages/ide/src/files.ts` | File operations with security |
| `packages/ide/src/terminal.ts` | Terminal with command allowlist |
| `packages/ide/src/types.ts` | TypeScript interfaces |
| `packages/ide/tests/*.test.ts` | 104 comprehensive tests |

---

## Browser Package Retrospective

### What went well?
- Mock-first approach enabled rapid TDD without Playwright complexity
- Clear separation of concerns: session → navigation → extraction → interaction
- Comprehensive test coverage: 144 tests in 4 test files
- Security: URL validation and protocol allowlist

### What could improve?
- Real Playwright integration deferred (mock-only for now)
- Could add visual regression testing support

### Deliverables Completed
| File | Purpose |
|------|---------|
| `packages/browser/src/session.ts` | BrowserSessionManager + BrowserSession |
| `packages/browser/src/types.ts` | All browser type definitions |
| `packages/browser/tests/session.test.ts` | 28 session management tests |
| `packages/browser/tests/navigation.test.ts` | 29 navigation/screenshot tests |
| `packages/browser/tests/extraction.test.ts` | 41 DOM extraction tests |
| `packages/browser/tests/interactions.test.ts` | 46 user interaction tests |

---

## Notes

- Docker containers deferred to Sprint 06 (US-07-005, US-08-006)
- Orchestrator integration deferred to Sprint 06 (US-07-007, US-08-007)
- Focus this sprint on core functionality with mock/local testing
- Security hardening (network allowlist, quotas) in Sprint 06
