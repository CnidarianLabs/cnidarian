# Sprint 05: Stories Detail

This document expands on each story with implementation notes and test strategies.

---

## Browser Stories

### US-07-001: Browser Session Management

**Goal**: Isolated Playwright browser contexts per agent

**Implementation Notes**:
- Use `browser.newContext()` for isolation (not just `newPage()`)
- Each context has its own cookies, localStorage, service workers
- Track sessions in a Map<sessionId, BrowserSession>
- Implement timeout mechanism with `setTimeout`/`clearTimeout`

**Test Strategy**:
```typescript
describe('BrowserSessionManager', () => {
  describe('createSession', () => {
    it('creates unique session with ID');
    it('sessions are isolated from each other');
    it('accepts optional configuration');
  });

  describe('getSession', () => {
    it('returns existing session');
    it('returns undefined for unknown session');
    it('updates lastActivity timestamp');
  });

  describe('destroySession', () => {
    it('closes browser context');
    it('removes session from tracking');
    it('handles already-destroyed session');
  });

  describe('timeout', () => {
    it('destroys session after inactivity');
    it('resets timeout on activity');
  });
});
```

---

### US-07-002: Navigation and Screenshots

**Goal**: Navigate URLs and capture visual state

**Implementation Notes**:
- Use `page.goto(url, { waitUntil: 'networkidle' })` for stable loads
- Screenshot returns `Buffer` for flexibility
- Support full-page and viewport-only screenshots
- Handle navigation errors gracefully

**Test Strategy**:
```typescript
describe('Navigation', () => {
  it('navigates to URL');
  it('waits for page load');
  it('returns current URL after navigation');
  it('handles navigation timeout');
  it('handles invalid URL');
});

describe('Screenshot', () => {
  it('captures viewport screenshot');
  it('captures full page screenshot');
  it('returns Buffer');
  it('handles empty page');
});
```

---

### US-07-003: DOM Extraction

**Goal**: Extract structured content for LLM consumption

**Implementation Notes**:
- `extractText()`: Use `page.innerText('body')` or similar
- `extractLinks()`: Query all `<a>` elements, get href and text
- `extractForms()`: Query `<form>` elements and their inputs
- `extractStructure()`: Build simplified tree representation

**Test Strategy**:
```typescript
describe('Extraction', () => {
  describe('extractText', () => {
    it('extracts visible text');
    it('excludes hidden elements');
    it('handles empty page');
  });

  describe('extractLinks', () => {
    it('returns all links with href and text');
    it('handles relative URLs');
    it('handles links without text');
  });

  describe('extractForms', () => {
    it('returns form fields');
    it('includes current values');
    it('identifies field types');
  });
});
```

---

### US-07-004: User Interactions

**Goal**: Interact with page elements

**Implementation Notes**:
- Use Playwright's auto-waiting selectors
- `click()`: `page.click(selector)`
- `type()`: `page.fill(selector, text)` or `page.type()`
- `select()`: `page.selectOption(selector, value)`
- `scroll()`: `page.evaluate()` with scroll commands

**Test Strategy**:
```typescript
describe('Interactions', () => {
  describe('click', () => {
    it('clicks element');
    it('waits for element to be visible');
    it('handles element not found');
  });

  describe('type', () => {
    it('types into input');
    it('clears existing content first');
    it('handles textarea');
  });

  describe('select', () => {
    it('selects dropdown option by value');
    it('selects by label');
    it('handles multi-select');
  });

  describe('scroll', () => {
    it('scrolls down');
    it('scrolls up');
    it('scrolls to element');
  });
});
```

---

## IDE Stories

### US-08-001: Workspace Management

**Goal**: Isolated filesystems per agent project

**Implementation Notes**:
- Create temp directory per workspace: `os.tmpdir()` + UUID
- Track workspaces in Map<workspaceId, Workspace>
- Validate all paths stay within workspace root
- Clean up on destroy (rm -rf equivalent)

**Test Strategy**:
```typescript
describe('WorkspaceManager', () => {
  describe('createWorkspace', () => {
    it('creates unique workspace');
    it('creates root directory');
    it('accepts agent ID');
  });

  describe('getWorkspace', () => {
    it('returns existing workspace');
    it('returns undefined for unknown');
  });

  describe('destroyWorkspace', () => {
    it('removes workspace directory');
    it('removes from tracking');
  });

  describe('isolation', () => {
    it('workspaces cannot access each other');
    it('prevents path traversal');
  });
});
```

---

### US-08-002: File Operations

**Goal**: Read, write, and edit files within workspace

**Implementation Notes**:
- All paths relative to workspace root
- Validate paths don't escape workspace
- `editFile` uses string replacement (not full diff for simplicity)
- `deleteFile` moves to `.trash/` within workspace

**Test Strategy**:
```typescript
describe('FileOperations', () => {
  describe('readFile', () => {
    it('reads file contents');
    it('handles file not found');
    it('handles binary files');
  });

  describe('writeFile', () => {
    it('creates new file');
    it('overwrites existing file');
    it('creates parent directories');
  });

  describe('editFile', () => {
    it('applies string replacement');
    it('handles multiple replacements');
    it('errors on no match');
  });

  describe('deleteFile', () => {
    it('moves to trash');
    it('handles file not found');
  });

  describe('listFiles', () => {
    it('lists directory contents');
    it('includes file metadata');
  });
});
```

---

### US-08-003: Terminal Execution

**Goal**: Run commands in controlled environment

**Implementation Notes**:
- Use `execa` for command execution
- Command allowlist: `npm`, `pnpm`, `node`, `git`, `cat`, `ls`, etc.
- Timeout default: 30 seconds
- Capture stdout and stderr separately
- Run commands from workspace root as cwd

**Test Strategy**:
```typescript
describe('Terminal', () => {
  describe('runCommand', () => {
    it('executes allowed command');
    it('captures stdout');
    it('captures stderr');
    it('returns exit code');
  });

  describe('security', () => {
    it('blocks disallowed command');
    it('times out long-running command');
    it('runs in workspace directory');
  });

  describe('isCommandAllowed', () => {
    it('allows npm commands');
    it('allows git commands');
    it('blocks rm -rf /');
    it('blocks curl to external');
  });
});
```

---

## Implementation Order

Recommended order based on dependencies:

1. **US-08-001**: Workspace Management (foundation for IDE)
2. **US-08-002**: File Operations (uses workspace)
3. **US-07-001**: Browser Session Management (foundation for browser)
4. **US-07-002**: Navigation and Screenshots (uses session)
5. **US-07-003**: DOM Extraction (uses session)
6. **US-07-004**: User Interactions (uses session)
7. **US-08-003**: Terminal Execution (can be parallel)

This order allows incremental testing and builds on prior work.
