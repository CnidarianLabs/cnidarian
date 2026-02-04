# US-08-002: File Operations

**Story**: As an agent, I want to read, write, and edit files, so that I can modify code.

**Sprint**: 05 - Sandbox Environment
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/ide/src/files.ts` - Workspace class with file operations
- `/packages/ide/tests/files.test.ts` - 36 comprehensive tests

### Acceptance Criteria Met
- [x] `workspace.readFile(path)` returns file contents
- [x] `workspace.writeFile(path, content)` creates/overwrites file
- [x] `workspace.writeFile` creates parent directories as needed
- [x] `workspace.editFile(path, { old, new })` applies replacement
- [x] `workspace.deleteFile(path)` moves to workspace trash
- [x] `workspace.listFiles(directory)` lists contents
- [x] File-not-found errors are descriptive

---

## Implementation

### Workspace Class

```typescript
export class Workspace {
  constructor(info: WorkspaceInfo, manager: WorkspaceManager);

  async writeFile(path: string, content: string): Promise<void>;
  async readFile(path: string): Promise<string>;
  async editFile(path: string, edit: EditOperation, options?: EditOptions): Promise<void>;
  async deleteFile(path: string): Promise<void>;
  async listFiles(directory: string): Promise<FileInfo[]>;
  async exists(path: string): Promise<boolean>;
}
```

### Key Features
- All paths validated against workspace root (no escaping)
- Parent directories created automatically on write
- Delete moves to `.trash/` folder (recoverable)
- Edit supports first-occurrence or replace-all modes
- Unicode content fully supported
- `.trash` excluded from directory listings

### Security
- Uses WorkspaceManager's `isPathSafe()` for validation
- Throws `IDEError` with `PATH_TRAVERSAL` code on violation
- Absolute paths rejected
- `../` traversal attempts rejected

---

## Test Results

```
✓ tests/files.test.ts (36 tests) 23ms
  ✓ writeFile (8 tests)
  ✓ readFile (5 tests)
  ✓ editFile (7 tests)
  ✓ deleteFile (4 tests)
  ✓ listFiles (8 tests)
  ✓ exists (4 tests)
```

Combined with workspace tests: **68 tests passing**

---

## TDD Workflow

1. **RED**: Wrote 36 failing tests defining expected behavior
2. **GREEN**: Implemented Workspace class to pass all tests
3. **REFACTOR**: Clean implementation, no refactoring needed

---

## Notes

- Uses Node.js built-in `fs` module
- Synchronous file operations wrapped in async interface for future extensibility
- Trash uses timestamp prefix for uniqueness
- Integrates with WorkspaceManager for path security
