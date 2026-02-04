/**
 * Git Tools Tests
 *
 * Tests for version control operations in workspaces.
 */

import { describe, it, expect, vi } from 'vitest';
import {
  createGitCloneTool,
  createGitStatusTool,
  createGitAddTool,
  createGitCommitTool,
  createGitPushTool,
  createGitPullTool,
  createGitFetchTool,
  createGitCheckoutTool,
  createGitBranchTool,
  createGitCreateBranchTool,
  createGitDeleteBranchTool,
  createGitLogTool,
  createGitDiffTool,
  createGitCreatePRTool,
  getGitTools,
  registerGitTools,
  type GitToolContext,
  type GitOperations,
  type GitHubAPI,
  type GitStatus,
  type GitBranch,
  type GitLogEntry,
} from '../../src/tools/git';

// ============================================================================
// Mock Implementations
// ============================================================================

function createMockGitOperations(overrides: Partial<GitOperations> = {}): GitOperations {
  const defaultStatus: GitStatus = {
    current: 'main',
    tracking: 'origin/main',
    modified: [],
    created: [],
    deleted: [],
    staged: [],
    ahead: 0,
    behind: 0,
    isClean: true,
  };

  const defaultBranches: GitBranch[] = [
    { name: 'main', current: true, tracking: 'origin/main' },
    { name: 'develop', current: false },
  ];

  const defaultLog: GitLogEntry[] = [
    { hash: 'abc123', message: 'Initial commit', author: 'Agent', date: '2026-02-01' },
  ];

  return {
    clone: vi.fn().mockResolvedValue(undefined),
    status: vi.fn().mockResolvedValue(defaultStatus),
    add: vi.fn().mockResolvedValue(undefined),
    commit: vi.fn().mockResolvedValue({ hash: 'def456' }),
    push: vi.fn().mockResolvedValue(undefined),
    pull: vi.fn().mockResolvedValue(undefined),
    fetch: vi.fn().mockResolvedValue(undefined),
    checkout: vi.fn().mockResolvedValue(undefined),
    branch: vi.fn().mockResolvedValue(defaultBranches),
    createBranch: vi.fn().mockResolvedValue(undefined),
    deleteBranch: vi.fn().mockResolvedValue(undefined),
    log: vi.fn().mockResolvedValue(defaultLog),
    diff: vi.fn().mockResolvedValue('+ added line\n- removed line'),
    reset: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockGitHubAPI(overrides: Partial<GitHubAPI> = {}): GitHubAPI {
  return {
    createPullRequest: vi.fn().mockResolvedValue({
      number: 42,
      url: 'https://github.com/owner/repo/pull/42',
      title: 'Test PR',
      state: 'open',
    }),
    ...overrides,
  };
}

function createTestContext(
  gitOps?: GitOperations,
  github?: GitHubAPI
): () => GitToolContext {
  const ops = gitOps || createMockGitOperations();
  const context: GitToolContext = {
    agentId: 'agent-1',
    workspaceId: 'workspace-1',
    getGitOperations: vi.fn().mockResolvedValue(ops),
    getGitHubAPI: github ? () => github : undefined,
  };
  return () => context;
}

// ============================================================================
// Tests
// ============================================================================

describe('Git Tools', () => {
  describe('git_clone', () => {
    it('clones a repository successfully', async () => {
      const getContext = createTestContext();
      const tool = createGitCloneTool(getContext);

      const result = await tool.execute({ url: 'https://github.com/owner/repo.git' });

      expect(result.success).toBe(true);
      expect(result.url).toBe('https://github.com/owner/repo.git');
    });

    it('supports branch option', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCloneTool(getContext);

      await tool.execute({ url: 'https://github.com/owner/repo.git', branch: 'develop' });

      expect(ops.clone).toHaveBeenCalledWith('https://github.com/owner/repo.git', {
        branch: 'develop',
        depth: undefined,
      });
    });

    it('supports shallow clone', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCloneTool(getContext);

      await tool.execute({ url: 'https://github.com/owner/repo.git', depth: 1 });

      expect(ops.clone).toHaveBeenCalledWith('https://github.com/owner/repo.git', {
        branch: undefined,
        depth: 1,
      });
    });

    it('returns error on clone failure', async () => {
      const ops = createMockGitOperations({
        clone: vi.fn().mockRejectedValue(new Error('Repository not found')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitCloneTool(getContext);

      const result = await tool.execute({ url: 'https://github.com/owner/invalid.git' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Repository not found');
    });
  });

  describe('git_status', () => {
    it('returns repository status', async () => {
      const getContext = createTestContext();
      const tool = createGitStatusTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(result.current).toBe('main');
      expect(result.isClean).toBe(true);
    });

    it('shows modified files', async () => {
      const ops = createMockGitOperations({
        status: vi.fn().mockResolvedValue({
          current: 'feature',
          tracking: null,
          modified: ['src/index.ts', 'package.json'],
          created: ['src/new.ts'],
          deleted: [],
          staged: ['src/index.ts'],
          ahead: 1,
          behind: 0,
          isClean: false,
        }),
      });
      const getContext = createTestContext(ops);
      const tool = createGitStatusTool(getContext);

      const result = await tool.execute({});

      expect(result.modified).toContain('src/index.ts');
      expect(result.created).toContain('src/new.ts');
      expect(result.staged).toContain('src/index.ts');
      expect(result.ahead).toBe(1);
    });

    it('returns error on failure', async () => {
      const ops = createMockGitOperations({
        status: vi.fn().mockRejectedValue(new Error('Not a git repository')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitStatusTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Not a git repository');
    });
  });

  describe('git_add', () => {
    it('stages all files by default', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitAddTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(ops.add).toHaveBeenCalledWith(['.']);
    });

    it('stages specific files', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitAddTool(getContext);

      await tool.execute({ files: ['src/index.ts', 'package.json'] });

      expect(ops.add).toHaveBeenCalledWith(['src/index.ts', 'package.json']);
    });

    it('returns error on failure', async () => {
      const ops = createMockGitOperations({
        add: vi.fn().mockRejectedValue(new Error('Path not found')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitAddTool(getContext);

      const result = await tool.execute({ files: ['nonexistent.ts'] });

      expect(result.success).toBe(false);
    });
  });

  describe('git_commit', () => {
    it('commits with message', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCommitTool(getContext);

      const result = await tool.execute({ message: 'Add new feature' });

      expect(result.success).toBe(true);
      expect(result.hash).toBe('def456');
      expect(result.message).toBe('Add new feature');
    });

    it('stages specific files before commit', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCommitTool(getContext);

      await tool.execute({ message: 'Fix bug', files: ['src/fix.ts'] });

      expect(ops.add).toHaveBeenCalledWith(['src/fix.ts']);
      expect(ops.commit).toHaveBeenCalledWith('Fix bug');
    });

    it('returns error on empty commit', async () => {
      const ops = createMockGitOperations({
        commit: vi.fn().mockRejectedValue(new Error('Nothing to commit')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitCommitTool(getContext);

      const result = await tool.execute({ message: 'Empty commit' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Nothing to commit');
    });
  });

  describe('git_push', () => {
    it('pushes to origin by default', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitPushTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(ops.push).toHaveBeenCalledWith(undefined, undefined, { force: undefined });
    });

    it('pushes to specific remote and branch', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitPushTool(getContext);

      await tool.execute({ remote: 'upstream', branch: 'feature' });

      expect(ops.push).toHaveBeenCalledWith('upstream', 'feature', { force: undefined });
    });

    it('supports force push', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitPushTool(getContext);

      await tool.execute({ force: true });

      expect(ops.push).toHaveBeenCalledWith(undefined, undefined, { force: true });
    });

    it('returns error on rejection', async () => {
      const ops = createMockGitOperations({
        push: vi.fn().mockRejectedValue(new Error('Updates rejected')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitPushTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Updates rejected');
    });
  });

  describe('git_pull', () => {
    it('pulls from origin by default', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitPullTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(ops.pull).toHaveBeenCalled();
    });

    it('pulls from specific remote', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitPullTool(getContext);

      await tool.execute({ remote: 'upstream', branch: 'main' });

      expect(ops.pull).toHaveBeenCalledWith('upstream', 'main');
    });

    it('returns error on conflict', async () => {
      const ops = createMockGitOperations({
        pull: vi.fn().mockRejectedValue(new Error('Merge conflict')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitPullTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Merge conflict');
    });
  });

  describe('git_fetch', () => {
    it('fetches from all remotes by default', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitFetchTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(ops.fetch).toHaveBeenCalled();
    });

    it('fetches from specific remote', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitFetchTool(getContext);

      await tool.execute({ remote: 'upstream' });

      expect(ops.fetch).toHaveBeenCalledWith('upstream');
    });
  });

  describe('git_checkout', () => {
    it('checks out existing branch', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCheckoutTool(getContext);

      const result = await tool.execute({ target: 'develop' });

      expect(result.success).toBe(true);
      expect(ops.checkout).toHaveBeenCalledWith('develop', { create: undefined });
    });

    it('creates new branch with checkout', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCheckoutTool(getContext);

      await tool.execute({ target: 'new-feature', createBranch: true });

      expect(ops.checkout).toHaveBeenCalledWith('new-feature', { create: true });
    });

    it('checks out commit hash', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCheckoutTool(getContext);

      await tool.execute({ target: 'abc123' });

      expect(ops.checkout).toHaveBeenCalledWith('abc123', { create: undefined });
    });

    it('returns error on invalid ref', async () => {
      const ops = createMockGitOperations({
        checkout: vi.fn().mockRejectedValue(new Error('Reference not found')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitCheckoutTool(getContext);

      const result = await tool.execute({ target: 'nonexistent' });

      expect(result.success).toBe(false);
    });
  });

  describe('git_branch', () => {
    it('lists local branches', async () => {
      const getContext = createTestContext();
      const tool = createGitBranchTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(result.branches).toHaveLength(2);
      expect(result.count).toBe(2);
    });

    it('lists all branches including remote', async () => {
      const ops = createMockGitOperations({
        branch: vi.fn().mockResolvedValue([
          { name: 'main', current: true },
          { name: 'origin/main', current: false },
          { name: 'origin/develop', current: false },
        ]),
      });
      const getContext = createTestContext(ops);
      const tool = createGitBranchTool(getContext);

      await tool.execute({ all: true });

      expect(ops.branch).toHaveBeenCalledWith({ all: true });
    });
  });

  describe('git_create_branch', () => {
    it('creates and checks out branch by default', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCreateBranchTool(getContext);

      const result = await tool.execute({ name: 'new-feature' });

      expect(result.success).toBe(true);
      expect(result.checkedOut).toBe(true);
      expect(ops.createBranch).toHaveBeenCalledWith('new-feature', true);
    });

    it('creates branch without checkout', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitCreateBranchTool(getContext);

      await tool.execute({ name: 'backup', checkout: false });

      expect(ops.createBranch).toHaveBeenCalledWith('backup', false);
    });

    it('returns error if branch exists', async () => {
      const ops = createMockGitOperations({
        createBranch: vi.fn().mockRejectedValue(new Error('Branch already exists')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitCreateBranchTool(getContext);

      const result = await tool.execute({ name: 'main' });

      expect(result.success).toBe(false);
    });
  });

  describe('git_delete_branch', () => {
    it('deletes a branch', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitDeleteBranchTool(getContext);

      const result = await tool.execute({ name: 'old-feature' });

      expect(result.success).toBe(true);
      expect(ops.deleteBranch).toHaveBeenCalledWith('old-feature', undefined);
    });

    it('force deletes unmerged branch', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitDeleteBranchTool(getContext);

      await tool.execute({ name: 'unmerged', force: true });

      expect(ops.deleteBranch).toHaveBeenCalledWith('unmerged', true);
    });

    it('returns error for current branch', async () => {
      const ops = createMockGitOperations({
        deleteBranch: vi.fn().mockRejectedValue(new Error('Cannot delete current branch')),
      });
      const getContext = createTestContext(ops);
      const tool = createGitDeleteBranchTool(getContext);

      const result = await tool.execute({ name: 'main' });

      expect(result.success).toBe(false);
    });
  });

  describe('git_log', () => {
    it('shows commit history', async () => {
      const getContext = createTestContext();
      const tool = createGitLogTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(result.commits).toHaveLength(1);
      expect(result.commits[0].hash).toBe('abc123');
    });

    it('respects maxCount option', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitLogTool(getContext);

      await tool.execute({ maxCount: 5 });

      expect(ops.log).toHaveBeenCalledWith({ maxCount: 5 });
    });

    it('defaults to 10 commits', async () => {
      const ops = createMockGitOperations();
      const getContext = createTestContext(ops);
      const tool = createGitLogTool(getContext);

      await tool.execute({});

      expect(ops.log).toHaveBeenCalledWith({ maxCount: 10 });
    });
  });

  describe('git_diff', () => {
    it('shows unstaged changes', async () => {
      const getContext = createTestContext();
      const tool = createGitDiffTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(result.diff).toContain('+ added line');
      expect(result.staged).toBe(false);
    });

    it('shows staged changes', async () => {
      const ops = createMockGitOperations({
        diff: vi.fn().mockResolvedValue('staged diff content'),
      });
      const getContext = createTestContext(ops);
      const tool = createGitDiffTool(getContext);

      const result = await tool.execute({ staged: true });

      expect(ops.diff).toHaveBeenCalledWith({ staged: true });
      expect(result.staged).toBe(true);
    });
  });

  describe('git_create_pr', () => {
    it('creates pull request', async () => {
      const github = createMockGitHubAPI();
      const getContext = createTestContext(undefined, github);
      const tool = createGitCreatePRTool(getContext);

      const result = await tool.execute({
        title: 'Add new feature',
        body: 'This PR adds...',
        head: 'feature-branch',
        base: 'main',
        owner: 'owner',
        repo: 'repo',
      });

      expect(result.success).toBe(true);
      expect(result.number).toBe(42);
      expect(result.url).toBe('https://github.com/owner/repo/pull/42');
    });

    it('returns error without GitHub API', async () => {
      const getContext = createTestContext();
      const tool = createGitCreatePRTool(getContext);

      const result = await tool.execute({
        title: 'Test',
        head: 'feature',
        base: 'main',
        owner: 'owner',
        repo: 'repo',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('GitHub API not configured');
    });

    it('returns error without owner/repo', async () => {
      const github = createMockGitHubAPI();
      const getContext = createTestContext(undefined, github);
      const tool = createGitCreatePRTool(getContext);

      const result = await tool.execute({
        title: 'Test',
        head: 'feature',
        base: 'main',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Owner and repo are required for PR creation');
    });

    it('returns error on API failure', async () => {
      const github = createMockGitHubAPI({
        createPullRequest: vi.fn().mockRejectedValue(new Error('Validation Failed')),
      });
      const getContext = createTestContext(undefined, github);
      const tool = createGitCreatePRTool(getContext);

      const result = await tool.execute({
        title: 'Test',
        head: 'feature',
        base: 'main',
        owner: 'owner',
        repo: 'repo',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Validation Failed');
    });
  });

  describe('getGitTools', () => {
    it('returns all 14 Git tools', () => {
      const tools = getGitTools(createTestContext());

      expect(tools).toHaveLength(14);
      expect(tools.map((t) => t.name)).toEqual([
        'git_clone',
        'git_status',
        'git_add',
        'git_commit',
        'git_push',
        'git_pull',
        'git_fetch',
        'git_checkout',
        'git_branch',
        'git_create_branch',
        'git_delete_branch',
        'git_log',
        'git_diff',
        'git_create_pr',
      ]);
    });

    it('all tools have valid definitions', () => {
      const tools = getGitTools(createTestContext());

      for (const tool of tools) {
        expect(tool.name).toBeTruthy();
        expect(tool.description).toBeTruthy();
        expect(tool.parameters).toBeTruthy();
        expect(typeof tool.execute).toBe('function');
      }
    });
  });

  describe('registerGitTools', () => {
    it('registers all Git tools with registry', () => {
      const registry = { register: vi.fn() };

      registerGitTools(registry, createTestContext());

      expect(registry.register).toHaveBeenCalledTimes(14);
    });

    it('registers tools with correct names', () => {
      const registered: string[] = [];
      const registry = {
        register: vi.fn((tool: any) => registered.push(tool.name)),
      };

      registerGitTools(registry, createTestContext());

      expect(registered).toContain('git_clone');
      expect(registered).toContain('git_commit');
      expect(registered).toContain('git_create_pr');
    });
  });
});
