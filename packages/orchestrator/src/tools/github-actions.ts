/**
 * GitHub Actions Tools
 *
 * Tools for creating, triggering, and monitoring GitHub Actions workflows.
 * Enables agents to set up CI/CD pipelines and automate deployments.
 */

import { z } from 'zod';
import type { ToolDefinition } from './registry.js';

// ============================================================================
// Types
// ============================================================================

/**
 * GitHub workflow run status
 */
export type WorkflowRunStatus =
  | 'queued'
  | 'in_progress'
  | 'completed'
  | 'waiting'
  | 'requested'
  | 'pending';

/**
 * GitHub workflow run conclusion
 */
export type WorkflowRunConclusion =
  | 'success'
  | 'failure'
  | 'cancelled'
  | 'skipped'
  | 'timed_out'
  | 'action_required'
  | 'neutral'
  | null;

/**
 * Workflow file info
 */
export interface WorkflowFile {
  id: number;
  name: string;
  path: string;
  state: 'active' | 'deleted' | 'disabled_fork' | 'disabled_inactivity' | 'disabled_manually';
  createdAt: string;
  updatedAt: string;
}

/**
 * Workflow run info
 */
export interface WorkflowRun {
  id: number;
  name: string;
  status: WorkflowRunStatus;
  conclusion: WorkflowRunConclusion;
  workflowId: number;
  headBranch: string;
  headSha: string;
  event: string;
  createdAt: string;
  updatedAt: string;
  url: string;
  logsUrl: string;
}

/**
 * Workflow job info
 */
export interface WorkflowJob {
  id: number;
  name: string;
  status: WorkflowRunStatus;
  conclusion: WorkflowRunConclusion;
  startedAt: string | null;
  completedAt: string | null;
  steps: WorkflowStep[];
}

/**
 * Workflow step info
 */
export interface WorkflowStep {
  name: string;
  status: WorkflowRunStatus;
  conclusion: WorkflowRunConclusion;
  number: number;
  startedAt: string | null;
  completedAt: string | null;
}

/**
 * GitHub Actions API interface
 */
export interface GitHubActionsAPI {
  // Workflow files
  listWorkflows(owner: string, repo: string): Promise<WorkflowFile[]>;
  getWorkflow(owner: string, repo: string, workflowId: number | string): Promise<WorkflowFile>;

  // Workflow runs
  listWorkflowRuns(
    owner: string,
    repo: string,
    workflowId?: number | string,
    options?: { branch?: string; status?: WorkflowRunStatus; perPage?: number }
  ): Promise<WorkflowRun[]>;
  getWorkflowRun(owner: string, repo: string, runId: number): Promise<WorkflowRun>;
  triggerWorkflow(
    owner: string,
    repo: string,
    workflowId: number | string,
    ref: string,
    inputs?: Record<string, string>
  ): Promise<void>;
  cancelWorkflowRun(owner: string, repo: string, runId: number): Promise<void>;
  rerunWorkflow(owner: string, repo: string, runId: number): Promise<void>;

  // Jobs and logs
  listWorkflowJobs(owner: string, repo: string, runId: number): Promise<WorkflowJob[]>;
  getWorkflowLogs(owner: string, repo: string, runId: number): Promise<string>;

  // File operations
  createOrUpdateFile(
    owner: string,
    repo: string,
    path: string,
    content: string,
    message: string,
    branch?: string,
    sha?: string
  ): Promise<{ sha: string; path: string }>;
  getFileContent(
    owner: string,
    repo: string,
    path: string,
    ref?: string
  ): Promise<{ content: string; sha: string } | null>;
}

/**
 * Context for GitHub Actions tools
 */
export interface GitHubActionsToolContext {
  agentId: string;
  getGitHubActionsAPI(): GitHubActionsAPI;
}

// ============================================================================
// Workflow Templates
// ============================================================================

/**
 * Pre-built workflow templates for common CI/CD patterns
 */
export const workflowTemplates: Record<string, string> = {
  'node-ci': `name: Node.js CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18.x, 20.x]
    steps:
      - uses: actions/checkout@v4
      - name: Use Node.js \${{ matrix.node-version }}
        uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node-version }}
          cache: 'npm'
      - run: npm ci
      - run: npm run build --if-present
      - run: npm test
`,

  'pnpm-ci': `name: pnpm CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install
      - run: pnpm build
      - run: pnpm test
`,

  'deploy-vercel': `name: Deploy to Vercel
on:
  push:
    branches: [main]
env:
  VERCEL_ORG_ID: \${{ secrets.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: \${{ secrets.VERCEL_PROJECT_ID }}
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install --global vercel@latest
      - run: vercel pull --yes --environment=production --token=\${{ secrets.VERCEL_TOKEN }}
      - run: vercel build --prod --token=\${{ secrets.VERCEL_TOKEN }}
      - run: vercel deploy --prebuilt --prod --token=\${{ secrets.VERCEL_TOKEN }}
`,

  'docker-build': `name: Docker Build
on:
  push:
    branches: [main]
    tags: ['v*']
  pull_request:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        if: github.event_name != 'pull_request'
        with:
          registry: ghcr.io
          username: \${{ github.actor }}
          password: \${{ secrets.GITHUB_TOKEN }}
      - uses: docker/metadata-action@v5
        id: meta
        with:
          images: ghcr.io/\${{ github.repository }}
      - uses: docker/build-push-action@v5
        with:
          context: .
          push: \${{ github.event_name != 'pull_request' }}
          tags: \${{ steps.meta.outputs.tags }}
          labels: \${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
`,

  'release': `name: Release
on:
  push:
    tags: ['v*']
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v3
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install
      - run: pnpm build
      - uses: softprops/action-gh-release@v1
        with:
          generate_release_notes: true
`,

  'lint-format': `name: Lint & Format
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install
      - run: pnpm lint
      - run: pnpm format:check
`,
};

// ============================================================================
// Tool Definitions
// ============================================================================

/**
 * List available workflow templates
 */
export function createListWorkflowTemplatesTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_list_workflow_templates',
    description: 'List available pre-built workflow templates for common CI/CD patterns',
    schema: z.object({}),
    execute: async () => {
      const templates = Object.entries(workflowTemplates).map(([name, content]) => ({
        name,
        description: content.split('\n')[0].replace('name: ', ''),
        preview: content.split('\n').slice(0, 10).join('\n') + '\n...',
      }));

      return { templates };
    },
  };
}

/**
 * Get a specific workflow template
 */
export function createGetWorkflowTemplateTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_get_workflow_template',
    description: 'Get the full content of a workflow template',
    schema: z.object({
      templateName: z.string().describe('Name of the template (e.g., node-ci, pnpm-ci, deploy-vercel)'),
    }),
    execute: async (args) => {
      const template = workflowTemplates[args.templateName];
      if (!template) {
        return {
          error: `Template "${args.templateName}" not found`,
          availableTemplates: Object.keys(workflowTemplates),
        };
      }

      return { name: args.templateName, content: template };
    },
  };
}

/**
 * Create or update a workflow file
 */
export function createWorkflowFileTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_create_workflow',
    description: 'Create or update a GitHub Actions workflow file in a repository',
    schema: z.object({
      owner: z.string().describe('Repository owner (user or org)'),
      repo: z.string().describe('Repository name'),
      filename: z.string().describe('Workflow filename (e.g., ci.yml)'),
      content: z.string().describe('Workflow YAML content'),
      message: z.string().optional().describe('Commit message'),
      branch: z.string().optional().describe('Branch to commit to (defaults to main)'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();
      const path = `.github/workflows/${args.filename}`;

      // Check if file exists to get SHA for update
      const existing = await api.getFileContent(
        args.owner,
        args.repo,
        path,
        args.branch
      );

      const result = await api.createOrUpdateFile(
        args.owner,
        args.repo,
        path,
        args.content,
        args.message || `${existing ? 'Update' : 'Add'} workflow: ${args.filename}`,
        args.branch,
        existing?.sha
      );

      return {
        success: true,
        path: result.path,
        sha: result.sha,
        action: existing ? 'updated' : 'created',
      };
    },
  };
}

/**
 * List workflows in a repository
 */
export function createListWorkflowsTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_list_workflows',
    description: 'List all GitHub Actions workflows in a repository',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();
      const workflows = await api.listWorkflows(args.owner, args.repo);

      return { workflows };
    },
  };
}

/**
 * Trigger a workflow
 */
export function createTriggerWorkflowTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_trigger_workflow',
    description: 'Trigger a GitHub Actions workflow dispatch',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
      workflowId: z.union([z.string(), z.number()]).describe('Workflow ID or filename'),
      ref: z.string().optional().describe('Git ref (branch or tag, defaults to main)'),
      inputs: z.record(z.string()).optional().describe('Workflow inputs'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();

      await api.triggerWorkflow(
        args.owner,
        args.repo,
        args.workflowId,
        args.ref || 'main',
        args.inputs
      );

      return {
        success: true,
        message: `Workflow "${args.workflowId}" triggered on ref "${args.ref || 'main'}"`,
      };
    },
  };
}

/**
 * List workflow runs
 */
export function createListWorkflowRunsTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_list_workflow_runs',
    description: 'List recent workflow runs for a repository or specific workflow',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
      workflowId: z.union([z.string(), z.number()]).optional().describe('Filter by workflow ID'),
      branch: z.string().optional().describe('Filter by branch'),
      status: z
        .enum(['queued', 'in_progress', 'completed', 'waiting', 'requested', 'pending'])
        .optional()
        .describe('Filter by status'),
      limit: z.number().optional().describe('Max results (default 10)'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();

      const runs = await api.listWorkflowRuns(args.owner, args.repo, args.workflowId, {
        branch: args.branch,
        status: args.status,
        perPage: args.limit || 10,
      });

      return { runs };
    },
  };
}

/**
 * Get workflow run status
 */
export function createGetWorkflowRunStatusTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_get_workflow_status',
    description: 'Get the status and details of a specific workflow run',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
      runId: z.number().describe('Workflow run ID'),
      includeJobs: z.boolean().optional().describe('Include job details'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();

      const run = await api.getWorkflowRun(args.owner, args.repo, args.runId);
      let jobs: WorkflowJob[] | undefined;

      if (args.includeJobs) {
        jobs = await api.listWorkflowJobs(args.owner, args.repo, args.runId);
      }

      return { run, jobs };
    },
  };
}

/**
 * Get workflow logs
 */
export function createGetWorkflowLogsTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_get_workflow_logs',
    description: 'Get the logs from a workflow run',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
      runId: z.number().describe('Workflow run ID'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();

      const logs = await api.getWorkflowLogs(args.owner, args.repo, args.runId);

      return { logs };
    },
  };
}

/**
 * Cancel a workflow run
 */
export function createCancelWorkflowRunTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_cancel_workflow_run',
    description: 'Cancel a running workflow',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
      runId: z.number().describe('Workflow run ID'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();

      await api.cancelWorkflowRun(args.owner, args.repo, args.runId);

      return { success: true, message: `Workflow run ${args.runId} cancelled` };
    },
  };
}

/**
 * Re-run a workflow
 */
export function createRerunWorkflowTool(): ToolDefinition<GitHubActionsToolContext> {
  return {
    name: 'github_rerun_workflow',
    description: 'Re-run a failed or cancelled workflow',
    schema: z.object({
      owner: z.string().describe('Repository owner'),
      repo: z.string().describe('Repository name'),
      runId: z.number().describe('Workflow run ID'),
    }),
    execute: async (args, context) => {
      const api = context.getGitHubActionsAPI();

      await api.rerunWorkflow(args.owner, args.repo, args.runId);

      return { success: true, message: `Workflow run ${args.runId} re-triggered` };
    },
  };
}

// ============================================================================
// Tool Registration
// ============================================================================

/**
 * Get all GitHub Actions tools
 */
export function getGitHubActionsTools(): ToolDefinition<GitHubActionsToolContext>[] {
  return [
    createListWorkflowTemplatesTool(),
    createGetWorkflowTemplateTool(),
    createWorkflowFileTool(),
    createListWorkflowsTool(),
    createTriggerWorkflowTool(),
    createListWorkflowRunsTool(),
    createGetWorkflowRunStatusTool(),
    createGetWorkflowLogsTool(),
    createCancelWorkflowRunTool(),
    createRerunWorkflowTool(),
  ];
}

/**
 * Register all GitHub Actions tools with a registry
 */
export function registerGitHubActionsTools(
  registry: { register: (tool: ToolDefinition<GitHubActionsToolContext>) => void }
): void {
  for (const tool of getGitHubActionsTools()) {
    registry.register(tool);
  }
}
