# Sprint 10: IDE Integration with Orchestrator

**Duration**: Week 10
**Goal**: Make IDE package usable as an orchestrator tool with git operations

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 18 |
| Completed | 18 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### IDE Tools (Gap 4)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-10-001 | IDE Tool Definitions | 5 | 38 | **DONE** |
| US-10-002 | Git Operations | 5 | 47 | **DONE** |
| US-10-003 | Code-Server Embedding | 5 | 41 | **DONE** |
| US-10-004 | Project Scaffolding | 3 | 29 | **DONE** |
| **Subtotal** | | **18/18** | **155** | |

---

## Definition of Done

### US-10-001: IDE Tool Definitions
- [x] `ide_read_file` tool reads file content
- [x] `ide_write_file` tool writes/creates files
- [x] `ide_list_files` tool lists directory contents
- [x] `ide_run_command` tool executes terminal commands
- [x] `ide_search_files` tool searches across project
- [x] Orchestrator can call IDE tools
- [x] Tests written and passing (38 tests)

### US-10-002: Git Operations
- [x] `git_clone` tool clones repository
- [x] `git_status` tool shows working tree status
- [x] `git_commit` tool commits changes
- [x] `git_push` tool pushes to remote
- [x] `git_pull` tool pulls from remote
- [x] `git_branch` tool manages branches
- [x] `git_create_pr` tool opens pull request (GitHub API)
- [x] Tests written and passing (47 tests)

### US-10-003: Code-Server Embedding
- [x] Workspace CRUD API routes (`packages/api/src/routes/workspaces.ts`)
- [x] Token-based authentication for code-server access
- [x] code-server URL generation with folder path
- [x] Iframe embed in dashboard (`apps/web/src/components/ide/ide-viewer.tsx`)
- [x] File tree sidebar with directory navigation
- [x] Workspace selector component
- [x] useWorkspace hook for React (`apps/web/src/hooks/useWorkspace.ts`)
- [x] Docker infrastructure for code-server (`docker/ide/Dockerfile`)
- [x] Kubernetes manifests for deployment (`k8s/base/ide.yaml`)
- [x] Tests: 25 workspace API tests + 16 useWorkspace tests = 41 tests
- **Status**: **DONE**

### US-10-004: Project Scaffolding
- [x] Template selection (Next.js, Express, Python, TypeScript Library)
- [x] `scaffold_project` tool creates new project
- [x] Dependencies installed automatically
- [x] Git repository initialized
- [x] README generated from template
- [x] Tests written and passing (29 tests)

---

## Technical Architecture

### IDE Tools

```typescript
// packages/orchestrator/src/tools/ide.ts
import { WorkspaceManager } from '@cnidarian/ide';

export const ideReadFileTool: ToolDefinition = {
  name: 'ide_read_file',
  description: 'Read contents of a file in the workspace',
  schema: z.object({
    path: z.string(),
  }),
  execute: async (args, context) => {
    const workspace = await context.ideManager.getWorkspace(context.agentId);
    const content = await workspace.readFile(args.path);
    return { path: args.path, content };
  },
};

export const ideWriteFileTool: ToolDefinition = {
  name: 'ide_write_file',
  description: 'Write content to a file in the workspace',
  schema: z.object({
    path: z.string(),
    content: z.string(),
  }),
  execute: async (args, context) => {
    const workspace = await context.ideManager.getWorkspace(context.agentId);
    await workspace.writeFile(args.path, args.content);
    return { success: true, path: args.path };
  },
};

export const ideRunCommandTool: ToolDefinition = {
  name: 'ide_run_command',
  description: 'Run a terminal command in the workspace',
  schema: z.object({
    command: z.string(),
    cwd: z.string().optional(),
  }),
  execute: async (args, context) => {
    const workspace = await context.ideManager.getWorkspace(context.agentId);
    const result = await workspace.runTerminal(args.command, { cwd: args.cwd });
    return {
      success: result.exitCode === 0,
      exitCode: result.exitCode,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  },
};

export const ideSearchFilesTool: ToolDefinition = {
  name: 'ide_search_files',
  description: 'Search for files or content in the workspace',
  schema: z.object({
    query: z.string(),
    type: z.enum(['filename', 'content']),
    path: z.string().optional(),
  }),
  execute: async (args, context) => {
    const workspace = await context.ideManager.getWorkspace(context.agentId);
    const results = await workspace.search(args.query, {
      type: args.type,
      path: args.path,
    });
    return { results };
  },
};
```

### Git Operations

```typescript
// packages/ide/src/git.ts
import simpleGit, { SimpleGit } from 'simple-git';

export class GitManager {
  private git: SimpleGit;

  constructor(workspacePath: string) {
    this.git = simpleGit(workspacePath);
  }

  async clone(url: string, branch?: string): Promise<void> {
    await this.git.clone(url, '.', branch ? ['--branch', branch] : []);
  }

  async status(): Promise<GitStatus> {
    const status = await this.git.status();
    return {
      current: status.current,
      modified: status.modified,
      created: status.created,
      deleted: status.deleted,
      staged: status.staged,
      ahead: status.ahead,
      behind: status.behind,
    };
  }

  async commit(message: string, files?: string[]): Promise<string> {
    if (files) {
      await this.git.add(files);
    } else {
      await this.git.add('.');
    }
    const result = await this.git.commit(message);
    return result.commit;
  }

  async push(remote = 'origin', branch?: string): Promise<void> {
    await this.git.push(remote, branch);
  }

  async pull(remote = 'origin', branch?: string): Promise<void> {
    await this.git.pull(remote, branch);
  }

  async createBranch(name: string, checkout = true): Promise<void> {
    if (checkout) {
      await this.git.checkoutLocalBranch(name);
    } else {
      await this.git.branch([name]);
    }
  }
}

// GitHub PR creation
export async function createPullRequest(
  owner: string,
  repo: string,
  options: {
    title: string;
    body: string;
    head: string;
    base: string;
  }
): Promise<{ url: string; number: number }> {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  const { data } = await octokit.pulls.create({
    owner,
    repo,
    ...options,
  });
  return { url: data.html_url, number: data.number };
}
```

### Code-Server Embedding

```typescript
// packages/api/src/routes/workspaces.ts
router.get('/:id/url', authMiddleware, async (req, res) => {
  const workspace = await workspaceManager.getWorkspace(req.params.id);
  if (!workspace) {
    return res.status(404).json({ error: 'Workspace not found' });
  }

  // Generate authenticated URL for code-server
  const token = await generateCodeServerToken(req.userId, workspace.id);
  const url = `${CODE_SERVER_BASE_URL}/?folder=${workspace.path}&token=${token}`;

  res.json({ url });
});

// apps/web/src/components/ide/IDEViewer.tsx
interface IDEViewerProps {
  workspaceId: string;
}

export function IDEViewer({ workspaceId }: IDEViewerProps) {
  const { data: workspace } = useWorkspace(workspaceId);

  if (!workspace?.url) {
    return <LoadingSpinner />;
  }

  return (
    <iframe
      src={workspace.url}
      className="w-full h-full border-0"
      allow="clipboard-read; clipboard-write"
    />
  );
}
```

### Project Scaffolding

```typescript
// packages/ide/src/scaffold.ts
export interface ScaffoldTemplate {
  name: string;
  description: string;
  files: Record<string, string>; // path -> content
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  postInstall?: string[]; // Commands to run after npm install
}

export const templates: Record<string, ScaffoldTemplate> = {
  'nextjs-app': {
    name: 'Next.js App',
    description: 'Next.js 14 with App Router, TypeScript, Tailwind CSS',
    files: {
      'package.json': '...',
      'tsconfig.json': '...',
      'next.config.js': '...',
      'tailwind.config.ts': '...',
      'src/app/layout.tsx': '...',
      'src/app/page.tsx': '...',
    },
    dependencies: {
      'next': '^14.0.0',
      'react': '^18.2.0',
      'react-dom': '^18.2.0',
    },
    devDependencies: {
      'typescript': '^5.0.0',
      '@types/react': '^18.2.0',
      'tailwindcss': '^3.4.0',
    },
    postInstall: ['npx tailwindcss init'],
  },
  'express-api': { /* ... */ },
  'python-fastapi': { /* ... */ },
};

export async function scaffoldProject(
  workspace: Workspace,
  templateName: string,
  projectName: string
): Promise<void> {
  const template = templates[templateName];
  if (!template) throw new Error(`Unknown template: ${templateName}`);

  // Write template files
  for (const [path, content] of Object.entries(template.files)) {
    const rendered = content.replace(/\{\{projectName\}\}/g, projectName);
    await workspace.writeFile(path, rendered);
  }

  // Install dependencies
  await workspace.runTerminal('npm install');

  // Run post-install commands
  if (template.postInstall) {
    for (const cmd of template.postInstall) {
      await workspace.runTerminal(cmd);
    }
  }

  // Initialize git
  await workspace.runTerminal('git init');
  await workspace.runTerminal('git add .');
  await workspace.runTerminal(`git commit -m "Initial commit from ${template.name} template"`);
}
```

---

## Dependencies

```bash
# Git operations
pnpm --filter @cnidarian/ide add simple-git @octokit/rest

# Template rendering
pnpm --filter @cnidarian/ide add handlebars
```

---

## References

- Existing IDE package: `packages/ide/`
- Tech Debt: `.sprint/TECH_DEBT.md` (Gap 4)
- code-server docs: https://coder.com/docs/code-server
- simple-git: https://github.com/steveukx/git-js

---

## Blockers

- GitHub token required for PR creation
- code-server binary for embedding

---

## Notes

- Start with basic file operations
- Git operations are high-value for agent autonomy
- code-server embedding is nice-to-have
- Focus on tools orchestrator can use
