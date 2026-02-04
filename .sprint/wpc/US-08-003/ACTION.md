# US-08-003: Terminal Execution

**Status**: IN PROGRESS
**Started**: 2026-02-02
**Sprint**: 05 - Sandbox Environment

---

## Goal

Run commands in controlled environment within workspace.

## Acceptance Criteria

- [ ] `workspace.runCommand(cmd)` executes command
- [ ] Command runs in workspace directory
- [ ] Result includes stdout, stderr, exitCode
- [ ] Command allowlist enforced (npm, pnpm, node, git allowed)
- [ ] Dangerous commands blocked (rm -rf /, curl external)
- [ ] Commands timeout after configurable duration (default 30s)

---

## Implementation Plan

### Phase 1: RED (Write Failing Tests)
1. Write terminal execution tests
2. Write security tests for command blocking
3. Verify tests fail

### Phase 2: GREEN (Make Tests Pass)
1. Implement command execution with child_process
2. Implement command allowlist
3. Implement timeout handling

### Phase 3: REFACTOR
1. Clean up code
2. Ensure all tests still pass

---

## Progress Log

### 2026-02-02
- Started implementation
- Writing tests first (TDD)
