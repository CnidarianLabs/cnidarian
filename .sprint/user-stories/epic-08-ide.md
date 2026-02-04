# Epic 08: Virtual IDE

**Goal**: code-server integration for agent code editing in sandboxed workspaces.

---

## User Stories

### US-08-001: Workspace Management
**As an** agent
**I want** isolated workspaces for each project
**So that** my code changes don't affect others

**Acceptance Criteria**:
- [ ] `createWorkspace(agentId, projectPath)` creates isolated workspace
- [ ] Workspace has dedicated filesystem
- [ ] `destroyWorkspace(workspaceId)` cleans up
- [ ] Workspace limits enforced (disk quota)

**Test Cases**:
```typescript
it('creates isolated workspace', async () => {
  const ws1 = await ide.createWorkspace('agent-1', '/project-1');
  const ws2 = await ide.createWorkspace('agent-2', '/project-2');

  await ws1.writeFile('test.txt', 'hello');

  await expect(ws2.readFile('test.txt'))
    .rejects.toThrow('File not found');
});
```

---

### US-08-002: File Operations
**As an** agent
**I want** to read, write, and edit files
**So that** I can modify code

**Acceptance Criteria**:
- [ ] `readFile(path)` returns file contents
- [ ] `writeFile(path, content)` creates/overwrites file
- [ ] `editFile(path, diff)` applies diff to file
- [ ] `listFiles(directory)` lists directory contents
- [ ] `deleteFile(path)` moves to trash (not permanent delete)

**Test Cases**:
```typescript
it('writes and reads file', async () => {
  const ws = await ide.createWorkspace('test', '/project');

  await ws.writeFile('hello.ts', 'console.log("hello")');
  const content = await ws.readFile('hello.ts');

  expect(content).toBe('console.log("hello")');
});

it('applies diff', async () => {
  const ws = await ide.createWorkspace('test', '/project');
  await ws.writeFile('hello.ts', 'console.log("hello")');

  await ws.editFile('hello.ts', {
    old: 'hello',
    new: 'world',
  });

  const content = await ws.readFile('hello.ts');
  expect(content).toBe('console.log("world")');
});
```

---

### US-08-003: Terminal Execution
**As an** agent
**I want** to run commands in a controlled terminal
**So that** I can build and test code

**Acceptance Criteria**:
- [ ] `runCommand(cmd)` executes in workspace
- [ ] Command allowlist enforced
- [ ] Output captured and returned
- [ ] Timeout after configurable duration
- [ ] Environment variables isolated

**Test Cases**:
```typescript
it('runs allowed command', async () => {
  const ws = await ide.createWorkspace('test', '/project');
  await ws.writeFile('package.json', '{"scripts":{"test":"echo ok"}}');

  const result = await ws.runCommand('npm test');
  expect(result.stdout).toContain('ok');
});

it('blocks disallowed command', async () => {
  const ws = await ide.createWorkspace('test', '/project');

  await expect(ws.runCommand('rm -rf /'))
    .rejects.toThrow('Command not allowed');
});
```

---

### US-08-004: Git Operations
**As an** agent
**I want** to perform git operations
**So that** I can version and share code

**Acceptance Criteria**:
- [ ] `gitStatus()` shows working tree status
- [ ] `gitCommit(message)` commits staged changes
- [ ] `gitPush()` pushes to remote (requires approval)
- [ ] `gitPull()` pulls from remote
- [ ] `gitBranch(name)` creates new branch

**Test Cases**:
```typescript
it('commits changes', async () => {
  const ws = await ide.createWorkspace('test', '/project');
  await ws.runCommand('git init');
  await ws.writeFile('README.md', '# Test');
  await ws.runCommand('git add README.md');

  await ws.gitCommit('Initial commit');

  const log = await ws.runCommand('git log --oneline');
  expect(log.stdout).toContain('Initial commit');
});
```

---

### US-08-005: Extension Configuration
**As a** platform admin
**I want** pre-configured extensions
**So that** agents have good tooling out of the box

**Acceptance Criteria**:
- [ ] TypeScript/JavaScript LSP installed
- [ ] Python LSP installed
- [ ] ESLint and Prettier configured
- [ ] Git extension working
- [ ] Extensions list in `docker/ide/extensions.txt`

**Test Cases**:
```bash
# Verify extensions installed
docker exec <container> code-server --list-extensions

# Expected:
# esbenp.prettier-vscode
# dbaeumer.vscode-eslint
# ms-python.python
```

---

### US-08-006: Docker Container
**As a** platform admin
**I want** IDE running in isolated container
**So that** agents can't escape sandbox

**Acceptance Criteria**:
- [ ] `docker/ide/Dockerfile` builds successfully
- [ ] Container has no privileged capabilities
- [ ] Network limited (only git remotes allowed)
- [ ] Resource limits enforced
- [ ] Persistent workspace volume

**Test Cases**:
```bash
# Build container
docker build -t cnidarian/ide docker/ide/

# Run with limits
docker run --rm \
  --security-opt no-new-privileges \
  --cap-drop ALL \
  --memory 4g \
  --cpus 2 \
  -v workspace:/workspace \
  cnidarian/ide
```

---

### US-08-007: Orchestrator Integration
**As an** orchestrator
**I want** IDE as a tool node
**So that** agents can code during conversations

**Acceptance Criteria**:
- [ ] `ideTool` registered in tool registry
- [ ] Tool accepts actions: read, write, edit, run, git
- [ ] Results (file contents, command output) returned to state
- [ ] Workspaces cleaned up after conversation ends

**Test Cases**:
```typescript
it('uses IDE tool in graph', async () => {
  const graph = createBaseGraph({
    tools: [ideTool],
  });

  const result = await graph.invoke({
    message: 'Create a hello world TypeScript file',
  });

  expect(result.toolResults).toContainEqual({
    tool: 'ide',
    action: 'write',
    path: expect.stringContaining('.ts'),
  });
});
```

---

## Dependencies

- Epic 01 (Foundation)
- Epic 03 (Orchestrator) for US-08-007

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-08-001 | 5 | Workspace isolation |
| US-08-002 | 3 | Basic file ops |
| US-08-003 | 5 | Terminal security |
| US-08-004 | 5 | Git integration |
| US-08-005 | 3 | Extension setup |
| US-08-006 | 5 | Container security |
| US-08-007 | 5 | Integration |
| **Total** | **31** | |

---

## Sprint Assignment

**Sprint 05**: US-08-001, US-08-002, US-08-003
**Sprint 06**: US-08-004, US-08-005, US-08-006, US-08-007
