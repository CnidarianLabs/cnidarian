# US-08-003: Terminal Execution

**Story**: As an agent, I want to run commands in a controlled terminal, so that I can build and test code.

**Sprint**: 05 - Sandbox Environment
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/ide/src/terminal.ts` - Terminal class with command execution
- `/packages/ide/tests/terminal.test.ts` - 36 comprehensive tests

### Acceptance Criteria Met
- [x] `workspace.runCommand(cmd)` executes command
- [x] Command runs in workspace directory
- [x] Result includes stdout, stderr, exitCode
- [x] Command allowlist enforced (npm, pnpm, node, git allowed)
- [x] Dangerous commands blocked (rm -rf /, curl external)
- [x] Commands timeout after configurable duration (default 30s)

---

## Implementation

### Terminal Class

```typescript
export class Terminal {
  constructor(workspace: Workspace, config?: TerminalConfig);

  async runCommand(command: string, options?: CommandOptions): Promise<CommandResult>;
  isCommandAllowed(command: string): boolean;
}
```

### CommandResult

```typescript
interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}
```

### Security Features
- **Allowlist**: Only whitelisted commands can execute
- **Blocklist**: Dangerous commands always rejected
- **Chain parsing**: Checks all commands in pipes (|), AND (&&), OR (||)
- **Timeout**: Default 30s, configurable per-call
- **Process group killing**: Ensures child processes are terminated

### Default Allowed Commands
```typescript
[
  'echo', 'cat', 'ls', 'pwd', 'node', 'npm', 'pnpm', 'npx',
  'yarn', 'git', 'touch', 'mkdir', 'cp', 'mv', 'head', 'tail',
  'grep', 'find', 'which', 'env', 'printenv', 'date', 'whoami',
  'basename', 'dirname', 'realpath', 'wc', 'sort', 'uniq', 'diff',
  'test', '[', 'true', 'false', 'sleep'
]
```

### Blocked Commands (always rejected)
```typescript
[
  'rm', 'rmdir', 'curl', 'wget', 'sudo', 'su', 'chmod', 'chown',
  'dd', 'mkfs', 'fdisk', 'mount', 'umount', 'kill', 'killall',
  'pkill', 'shutdown', 'reboot', 'poweroff', 'halt', 'nc', 'netcat',
  'ncat', 'telnet', 'ssh', 'scp', 'rsync', 'ftp', 'sftp'
]
```

---

## Test Results

```
✓ tests/terminal.test.ts (36 tests) 863ms
  ✓ runCommand (8 tests)
  ✓ command allowlist (11 tests)
  ✓ isCommandAllowed (5 tests)
  ✓ timeout (4 tests)
  ✓ environment (2 tests)
  ✓ DEFAULT_ALLOWED_COMMANDS (2 tests)
  ✓ edge cases (4 tests)
```

Combined with workspace and file tests: **104 tests passing**

---

## TDD Workflow

1. **RED**: Wrote 36 failing tests defining expected behavior
2. **GREEN**: Implemented Terminal class to pass all tests
3. **REFACTOR**: Fixed process group killing for proper timeout handling

---

## Notes

- Uses Node.js `child_process.spawn` with shell
- Detached process groups enable proper timeout termination
- Environment variables can be passed per-command
- Shell is `sh -c` for consistent behavior across platforms
