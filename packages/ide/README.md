# @cnidarian/ide

Virtual IDE for Cnidarian AI agent code editing with sandboxed workspaces.

## Installation

```bash
npm install @cnidarian/ide
# or
pnpm add @cnidarian/ide
```

## Usage

```typescript
import { WorkspaceManager, FileOperations, Terminal } from '@cnidarian/ide';

// Create workspace manager
const workspaces = new WorkspaceManager({
  baseDir: '/tmp/cnidarian-workspaces'
});

// Create workspace
const workspace = await workspaces.create({
  agentId: 'agent-1',
  name: 'my-project'
});

// File operations
const files = new FileOperations(workspace);

await files.write('src/index.ts', `
  export function hello() {
    return 'Hello, World!';
  }
`);

const content = await files.read('src/index.ts');
const listing = await files.list('src/');

// Terminal execution
const terminal = new Terminal(workspace, {
  allowlist: ['npm', 'node', 'tsc', 'pnpm']
});

const result = await terminal.execute('npm install');
console.log(result.stdout);
```

## Features

- **Isolated Workspaces**: Per-agent sandboxed filesystems
- **File Operations**: Read, write, list, delete with path traversal protection
- **Terminal Execution**: Command allowlist for safe execution
- **Git Operations**: Clone, commit, push (planned)
- **Extension Support**: VSCode extension configuration (planned)

## Security

- Path traversal protection prevents escaping workspace
- Command allowlisting restricts terminal commands
- Configurable resource limits

## Configuration

```typescript
const workspaces = new WorkspaceManager({
  baseDir: '/tmp/cnidarian-workspaces',
  maxSize: 100 * 1024 * 1024, // 100MB per workspace
  cleanup: true // Auto-cleanup on session end
});
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
