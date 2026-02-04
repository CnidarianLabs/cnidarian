# Sprint 05: Acceptance Criteria

Detailed acceptance criteria checklist for Sprint 05 completion.

---

## Browser Package (@cnidarian/browser)

### US-07-001: Browser Session Management
- [ ] `BrowserSessionManager.createSession(agentId)` spawns new browser context
- [ ] Sessions have unique IDs
- [ ] Sessions are isolated (cookies, storage, history don't leak)
- [ ] `getSession(sessionId)` returns session or undefined
- [ ] `destroySession(sessionId)` cleans up completely
- [ ] Session auto-destroys after configurable timeout
- [ ] Timeout resets on activity
- [ ] **Tests**: Session isolation verified with localStorage test

### US-07-002: Navigation and Screenshots
- [ ] `session.navigate(url)` goes to URL
- [ ] Navigation waits for page load
- [ ] `session.currentUrl()` returns current URL
- [ ] `session.screenshot()` returns PNG Buffer
- [ ] `session.screenshot({ fullPage: true })` captures entire page
- [ ] Navigation timeout is configurable
- [ ] Invalid URLs handled gracefully
- [ ] **Tests**: Navigate to example.com, verify screenshot is > 1KB

### US-07-003: DOM Extraction
- [ ] `session.extractText()` returns visible text
- [ ] `session.extractLinks()` returns array of `{ text, href }`
- [ ] `session.extractForms()` returns form fields with types and values
- [ ] `session.extractStructure()` returns simplified DOM tree (optional)
- [ ] Hidden elements excluded from text extraction
- [ ] **Tests**: Extract text from example.com, verify contains "Example Domain"

### US-07-004: User Interactions
- [ ] `session.click(selector)` clicks element
- [ ] `session.type(selector, text)` types into input
- [ ] `session.select(selector, value)` selects dropdown option
- [ ] `session.scroll(direction, amount)` scrolls page
- [ ] All methods wait for element visibility
- [ ] Element-not-found errors are descriptive
- [ ] **Tests**: Fill form on test page, verify values entered

---

## IDE Package (@cnidarian/ide)

### US-08-001: Workspace Management
- [ ] `WorkspaceManager.createWorkspace(agentId, name)` creates workspace
- [ ] Workspace has unique ID
- [ ] Workspace has isolated filesystem directory
- [ ] `getWorkspace(id)` returns workspace or undefined
- [ ] `destroyWorkspace(id)` removes directory and tracking
- [ ] `listWorkspaces(agentId)` returns agent's workspaces
- [ ] Path traversal attacks prevented (../ doesn't escape)
- [ ] **Tests**: Two workspaces can't access each other's files

### US-08-002: File Operations
- [ ] `workspace.readFile(path)` returns file contents
- [ ] `workspace.writeFile(path, content)` creates/overwrites file
- [ ] `workspace.writeFile` creates parent directories as needed
- [ ] `workspace.editFile(path, { old, new })` applies replacement
- [ ] `workspace.deleteFile(path)` moves to workspace trash
- [ ] `workspace.listFiles(directory)` lists contents
- [ ] File-not-found errors are descriptive
- [ ] **Tests**: Write file, read it back, verify content matches

### US-08-003: Terminal Execution
- [ ] `workspace.runCommand(cmd)` executes command
- [ ] Command runs in workspace directory
- [ ] Result includes stdout, stderr, exitCode
- [ ] Command allowlist enforced (npm, pnpm, node, git allowed)
- [ ] Dangerous commands blocked (rm -rf /, curl external)
- [ ] Commands timeout after configurable duration (default 30s)
- [ ] **Tests**: Run `npm init -y`, verify package.json created

---

## Package Requirements

### Both Packages
- [ ] `package.json` with correct name and dependencies
- [ ] `tsconfig.json` extending root config
- [ ] `tsup.config.ts` for ESM/CJS build
- [ ] `vitest.config.ts` for tests
- [ ] Build produces `dist/` with types
- [ ] All exports in `src/index.ts`

### Test Coverage
- [ ] Browser package: minimum 30 tests
- [ ] IDE package: minimum 25 tests
- [ ] All tests pass (`pnpm test`)
- [ ] No TypeScript errors (`pnpm build`)

---

## Documentation Requirements

- [ ] WPA entries created when story work begins
- [ ] WPC entries created when story completes
- [ ] SPRINT.md updated with actual points/status
- [ ] Code comments for non-obvious logic

---

## Sprint Complete Checklist

- [ ] All stories DONE
- [ ] All tests passing
- [ ] Both packages build
- [ ] WPC created for each story
- [ ] SPRINT.md shows status COMPLETE
- [ ] No known bugs or regressions
