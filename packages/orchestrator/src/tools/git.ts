/**
 * Git Tools
 *
 * Tools for version control operations in workspaces.
 * Provides clone, status, commit, push, pull, branch, and PR creation.
 */

import { z } from 'zod';
import type { ToolDefinition } from './registry';

// ============================================================================
// Types
// ============================================================================

/**
 * Git status information
 */
export interface GitStatus {
  current: string | null;
  tracking: string | null;
  modified: string[];
  created: string[];
  deleted: string[];
  staged: string[];
  ahead: number;
  behind: number;
  isClean: boolean;
}

/**
 * Git log entry
 */
export interface GitLogEntry {
  hash: string;
  message: string;
  author: string;
  date: string;
}

/**
 * Git branch info
 */
export interface GitBranch {
  name: string;
  current: boolean;
  tracking?: string;
}

/**
 * Pull request info
 */
export interface PullRequestInfo {
  number: number;
  url: string;
  title: string;
  state: 'open' | 'closed' | 'merged';
}

/**
 * Git operations interface - to be implemented by workspace
 */
export interface GitOperations {
  clone(url: string, options?: { branch?: string; depth?: number }): Promise<void>;
  status(): Promise<GitStatus>;
  add(files: string[]): Promise<void>;
  commit(message: string): Promise<{ hash: string }>;
  push(remote?: string, branch?: string, options?: { force?: boolean }): Promise<void>;
  pull(remote?: string, branch?: string): Promise<void>;
  fetch(remote?: string): Promise<void>;
  checkout(branchOrCommit: string, options?: { create?: boolean }): Promise<void>;
  branch(options?: { all?: boolean }): Promise<GitBranch[]>;
  createBranch(name: string, checkout?: boolean): Promise<void>;
  deleteBranch(name: string, force?: boolean): Promise<void>;
  log(options?: { maxCount?: number }): Promise<GitLogEntry[]>;
  diff(options?: { staged?: boolean }): Promise<string>;
  reset(options?: { hard?: boolean; to?: string }): Promise<void>;
}

/**
 * GitHub API interface for PR operations
 */
export interface GitHubAPI {
  createPullRequest(options: {
    owner: string;
    repo: string;
    title: string;
    body: string;
    head: string;
    base: string;
  }): Promise<PullRequestInfo>;
}

/**
 * Context provided to Git tools
 */
export interface GitToolContext {
  agentId: string;
  workspaceId?: string;
  getGitOperations(): Promise<GitOperations>;
  getGitHubAPI?(): GitHubAPI;
}

// ============================================================================
// Tool Schemas
// ============================================================================

const cloneSchema = z.object({
  url: z.string().url().describe('Git repository URL to clone'),
  branch: z.string().optional().describe('Branch to clone (default: default branch)'),
  depth: z.number().optional().describe('Shallow clone depth (default: full clone)'),
});

const statusSchema = z.object({});

const addSchema = z.object({
  files: z
    .array(z.string())
    .optional()
    .describe('Files to stage (default: all changes)'),
});

const commitSchema = z.object({
  message: z.string().describe('Commit message'),
  files: z
    .array(z.string())
    .optional()
    .describe('Files to include in commit (default: staged files)'),
});

const pushSchema = z.object({
  remote: z.string().optional().describe('Remote name (default: origin)'),
  branch: z.string().optional().describe('Branch to push (default: current)'),
  force: z.boolean().optional().describe('Force push (use with caution)'),
});

const pullSchema = z.object({
  remote: z.string().optional().describe('Remote name (default: origin)'),
  branch: z.string().optional().describe('Branch to pull (default: current tracking)'),
});

const fetchSchema = z.object({
  remote: z.string().optional().describe('Remote name (default: all)'),
});

const checkoutSchema = z.object({
  target: z.string().describe('Branch name or commit hash to checkout'),
  createBranch: z.boolean().optional().describe('Create branch if it does not exist'),
});

const branchSchema = z.object({
  all: z.boolean().optional().describe('Include remote branches'),
});

const createBranchSchema = z.object({
  name: z.string().describe('Name of the new branch'),
  checkout: z.boolean().optional().describe('Checkout after creation (default: true)'),
});

const deleteBranchSchema = z.object({
  name: z.string().describe('Name of the branch to delete'),
  force: z.boolean().optional().describe('Force delete even if not fully merged'),
});

const logSchema = z.object({
  maxCount: z.number().optional().describe('Maximum number of commits to show'),
});

const diffSchema = z.object({
  staged: z.boolean().optional().describe('Show staged changes only'),
});

const createPRSchema = z.object({
  title: z.string().describe('Pull request title'),
  body: z.string().optional().describe('Pull request description'),
  head: z.string().describe('Branch containing changes'),
  base: z.string().describe('Branch to merge into'),
  owner: z.string().optional().describe('Repository owner (inferred from remote if not provided)'),
  repo: z.string().optional().describe('Repository name (inferred from remote if not provided)'),
});

// ============================================================================
// Tool Definitions
// ============================================================================

/**
 * Clone a git repository
 */
export function createGitCloneTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof cloneSchema> {
  return {
    name: 'git_clone',
    description:
      'Clone a git repository into the workspace. Supports branch selection and shallow clones.',
    parameters: cloneSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        await git.clone(args.url, {
          branch: args.branch,
          depth: args.depth,
        });
        return {
          success: true,
          url: args.url,
          branch: args.branch || 'default',
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Clone failed',
        };
      }
    },
  };
}

/**
 * Get git repository status
 */
export function createGitStatusTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof statusSchema> {
  return {
    name: 'git_status',
    description:
      'Get the status of the git repository, including modified, staged, and untracked files.',
    parameters: statusSchema,
    execute: async () => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        const status = await git.status();
        return {
          success: true,
          ...status,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Status failed',
        };
      }
    },
  };
}

/**
 * Stage files for commit
 */
export function createGitAddTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof addSchema> {
  return {
    name: 'git_add',
    description: 'Stage files for commit. Stages all changes if no files specified.',
    parameters: addSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        const files = args.files || ['.'];
        await git.add(files);
        return {
          success: true,
          staged: files,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Add failed',
        };
      }
    },
  };
}

/**
 * Commit staged changes
 */
export function createGitCommitTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof commitSchema> {
  return {
    name: 'git_commit',
    description: 'Commit staged changes with a message.',
    parameters: commitSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        // Stage specific files if provided
        if (args.files && args.files.length > 0) {
          await git.add(args.files);
        }

        const result = await git.commit(args.message);
        return {
          success: true,
          hash: result.hash,
          message: args.message,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Commit failed',
        };
      }
    },
  };
}

/**
 * Push changes to remote
 */
export function createGitPushTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof pushSchema> {
  return {
    name: 'git_push',
    description: 'Push commits to remote repository.',
    parameters: pushSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        await git.push(args.remote, args.branch, { force: args.force });
        return {
          success: true,
          remote: args.remote || 'origin',
          branch: args.branch || 'current',
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Push failed',
        };
      }
    },
  };
}

/**
 * Pull changes from remote
 */
export function createGitPullTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof pullSchema> {
  return {
    name: 'git_pull',
    description: 'Pull changes from remote repository.',
    parameters: pullSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        await git.pull(args.remote, args.branch);
        return {
          success: true,
          remote: args.remote || 'origin',
          branch: args.branch || 'current tracking',
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Pull failed',
        };
      }
    },
  };
}

/**
 * Fetch from remote
 */
export function createGitFetchTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof fetchSchema> {
  return {
    name: 'git_fetch',
    description: 'Fetch updates from remote without merging.',
    parameters: fetchSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        await git.fetch(args.remote);
        return {
          success: true,
          remote: args.remote || 'all',
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Fetch failed',
        };
      }
    },
  };
}

/**
 * Checkout branch or commit
 */
export function createGitCheckoutTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof checkoutSchema> {
  return {
    name: 'git_checkout',
    description: 'Switch to a different branch or checkout a specific commit.',
    parameters: checkoutSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        await git.checkout(args.target, { create: args.createBranch });
        return {
          success: true,
          target: args.target,
          created: args.createBranch || false,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Checkout failed',
        };
      }
    },
  };
}

/**
 * List branches
 */
export function createGitBranchTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof branchSchema> {
  return {
    name: 'git_branch',
    description: 'List branches in the repository.',
    parameters: branchSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        const branches = await git.branch({ all: args.all });
        return {
          success: true,
          branches,
          count: branches.length,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Branch list failed',
        };
      }
    },
  };
}

/**
 * Create a new branch
 */
export function createGitCreateBranchTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof createBranchSchema> {
  return {
    name: 'git_create_branch',
    description: 'Create a new branch.',
    parameters: createBranchSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        const checkout = args.checkout !== false;
        await git.createBranch(args.name, checkout);
        return {
          success: true,
          branch: args.name,
          checkedOut: checkout,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Create branch failed',
        };
      }
    },
  };
}

/**
 * Delete a branch
 */
export function createGitDeleteBranchTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof deleteBranchSchema> {
  return {
    name: 'git_delete_branch',
    description: 'Delete a branch.',
    parameters: deleteBranchSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        await git.deleteBranch(args.name, args.force);
        return {
          success: true,
          branch: args.name,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Delete branch failed',
        };
      }
    },
  };
}

/**
 * View commit history
 */
export function createGitLogTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof logSchema> {
  return {
    name: 'git_log',
    description: 'View commit history.',
    parameters: logSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        const entries = await git.log({ maxCount: args.maxCount || 10 });
        return {
          success: true,
          commits: entries,
          count: entries.length,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Log failed',
        };
      }
    },
  };
}

/**
 * View changes (diff)
 */
export function createGitDiffTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof diffSchema> {
  return {
    name: 'git_diff',
    description: 'View uncommitted changes.',
    parameters: diffSchema,
    execute: async (args) => {
      const context = getContext();
      const git = await context.getGitOperations();

      try {
        const diff = await git.diff({ staged: args.staged });
        return {
          success: true,
          diff,
          staged: args.staged || false,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Diff failed',
        };
      }
    },
  };
}

/**
 * Create a pull request on GitHub
 */
export function createGitCreatePRTool(
  getContext: () => GitToolContext
): ToolDefinition<typeof createPRSchema> {
  return {
    name: 'git_create_pr',
    description: 'Create a pull request on GitHub.',
    parameters: createPRSchema,
    execute: async (args) => {
      const context = getContext();
      const github = context.getGitHubAPI?.();

      if (!github) {
        return {
          success: false,
          error: 'GitHub API not configured',
        };
      }

      if (!args.owner || !args.repo) {
        return {
          success: false,
          error: 'Owner and repo are required for PR creation',
        };
      }

      try {
        const pr = await github.createPullRequest({
          owner: args.owner,
          repo: args.repo,
          title: args.title,
          body: args.body || '',
          head: args.head,
          base: args.base,
        });
        return {
          success: true,
          number: pr.number,
          url: pr.url,
          title: pr.title,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Create PR failed',
        };
      }
    },
  };
}

// ============================================================================
// Tool Registration Helper
// ============================================================================

/**
 * Register all Git tools with a tool registry
 */
export function registerGitTools(
  registry: { register: (tool: ToolDefinition) => void },
  getContext: () => GitToolContext
): void {
  const tools = [
    createGitCloneTool(getContext),
    createGitStatusTool(getContext),
    createGitAddTool(getContext),
    createGitCommitTool(getContext),
    createGitPushTool(getContext),
    createGitPullTool(getContext),
    createGitFetchTool(getContext),
    createGitCheckoutTool(getContext),
    createGitBranchTool(getContext),
    createGitCreateBranchTool(getContext),
    createGitDeleteBranchTool(getContext),
    createGitLogTool(getContext),
    createGitDiffTool(getContext),
    createGitCreatePRTool(getContext),
  ];

  for (const tool of tools) {
    registry.register(tool);
  }
}

/**
 * Get all Git tool definitions
 */
export function getGitTools(getContext: () => GitToolContext): ToolDefinition[] {
  return [
    createGitCloneTool(getContext),
    createGitStatusTool(getContext),
    createGitAddTool(getContext),
    createGitCommitTool(getContext),
    createGitPushTool(getContext),
    createGitPullTool(getContext),
    createGitFetchTool(getContext),
    createGitCheckoutTool(getContext),
    createGitBranchTool(getContext),
    createGitCreateBranchTool(getContext),
    createGitDeleteBranchTool(getContext),
    createGitLogTool(getContext),
    createGitDiffTool(getContext),
    createGitCreatePRTool(getContext),
  ];
}
