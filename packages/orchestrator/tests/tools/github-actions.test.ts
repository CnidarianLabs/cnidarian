/**
 * Tests for GitHub Actions Tools
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createListWorkflowTemplatesTool,
  createGetWorkflowTemplateTool,
  createWorkflowFileTool,
  createListWorkflowsTool,
  createTriggerWorkflowTool,
  createListWorkflowRunsTool,
  createGetWorkflowRunStatusTool,
  createGetWorkflowLogsTool,
  createCancelWorkflowRunTool,
  createRerunWorkflowTool,
  getGitHubActionsTools,
  registerGitHubActionsTools,
  workflowTemplates,
  type GitHubActionsAPI,
  type GitHubActionsToolContext,
  type WorkflowFile,
  type WorkflowRun,
  type WorkflowJob,
} from '../../src/tools/github-actions.js';

// Mock API
function createMockAPI(): GitHubActionsAPI {
  return {
    listWorkflows: vi.fn(),
    getWorkflow: vi.fn(),
    listWorkflowRuns: vi.fn(),
    getWorkflowRun: vi.fn(),
    triggerWorkflow: vi.fn(),
    cancelWorkflowRun: vi.fn(),
    rerunWorkflow: vi.fn(),
    listWorkflowJobs: vi.fn(),
    getWorkflowLogs: vi.fn(),
    createOrUpdateFile: vi.fn(),
    getFileContent: vi.fn(),
  };
}

function createMockContext(api: GitHubActionsAPI): GitHubActionsToolContext {
  return {
    agentId: 'test-agent',
    getGitHubActionsAPI: () => api,
  };
}

describe('GitHub Actions Tools', () => {
  let mockAPI: GitHubActionsAPI;
  let context: GitHubActionsToolContext;

  beforeEach(() => {
    mockAPI = createMockAPI();
    context = createMockContext(mockAPI);
  });

  describe('workflowTemplates', () => {
    it('includes node-ci template', () => {
      expect(workflowTemplates['node-ci']).toBeDefined();
      expect(workflowTemplates['node-ci']).toContain('Node.js CI');
      expect(workflowTemplates['node-ci']).toContain('npm ci');
    });

    it('includes pnpm-ci template', () => {
      expect(workflowTemplates['pnpm-ci']).toBeDefined();
      expect(workflowTemplates['pnpm-ci']).toContain('pnpm CI');
      expect(workflowTemplates['pnpm-ci']).toContain('pnpm install');
    });

    it('includes deploy-vercel template', () => {
      expect(workflowTemplates['deploy-vercel']).toBeDefined();
      expect(workflowTemplates['deploy-vercel']).toContain('Deploy to Vercel');
      expect(workflowTemplates['deploy-vercel']).toContain('vercel deploy');
    });

    it('includes docker-build template', () => {
      expect(workflowTemplates['docker-build']).toBeDefined();
      expect(workflowTemplates['docker-build']).toContain('Docker Build');
      expect(workflowTemplates['docker-build']).toContain('docker/build-push-action');
    });

    it('includes release template', () => {
      expect(workflowTemplates['release']).toBeDefined();
      expect(workflowTemplates['release']).toContain('Release');
      expect(workflowTemplates['release']).toContain('softprops/action-gh-release');
    });

    it('includes lint-format template', () => {
      expect(workflowTemplates['lint-format']).toBeDefined();
      expect(workflowTemplates['lint-format']).toContain('Lint & Format');
    });
  });

  describe('createListWorkflowTemplatesTool', () => {
    it('lists all available templates', async () => {
      const tool = createListWorkflowTemplatesTool();

      const result = await tool.execute({}, context);

      expect(result.templates).toBeDefined();
      expect(result.templates.length).toBeGreaterThan(0);
      expect(result.templates[0]).toHaveProperty('name');
      expect(result.templates[0]).toHaveProperty('description');
      expect(result.templates[0]).toHaveProperty('preview');
    });

    it('includes template names', async () => {
      const tool = createListWorkflowTemplatesTool();

      const result = await tool.execute({}, context);

      const names = result.templates.map((t: { name: string }) => t.name);
      expect(names).toContain('node-ci');
      expect(names).toContain('pnpm-ci');
      expect(names).toContain('deploy-vercel');
    });
  });

  describe('createGetWorkflowTemplateTool', () => {
    it('returns template content for valid name', async () => {
      const tool = createGetWorkflowTemplateTool();

      const result = await tool.execute({ templateName: 'node-ci' }, context);

      expect(result.name).toBe('node-ci');
      expect(result.content).toBe(workflowTemplates['node-ci']);
    });

    it('returns error for invalid name', async () => {
      const tool = createGetWorkflowTemplateTool();

      const result = await tool.execute({ templateName: 'invalid-template' }, context);

      expect(result.error).toBeDefined();
      expect(result.availableTemplates).toBeDefined();
    });
  });

  describe('createWorkflowFileTool', () => {
    it('creates new workflow file', async () => {
      const tool = createWorkflowFileTool();

      (mockAPI.getFileContent as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (mockAPI.createOrUpdateFile as ReturnType<typeof vi.fn>).mockResolvedValue({
        sha: 'abc123',
        path: '.github/workflows/ci.yml',
      });

      const result = await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          filename: 'ci.yml',
          content: workflowTemplates['node-ci'],
        },
        context
      );

      expect(result.success).toBe(true);
      expect(result.action).toBe('created');
      expect(result.path).toBe('.github/workflows/ci.yml');
      expect(mockAPI.createOrUpdateFile).toHaveBeenCalledWith(
        'testorg',
        'testrepo',
        '.github/workflows/ci.yml',
        workflowTemplates['node-ci'],
        'Add workflow: ci.yml',
        undefined,
        undefined
      );
    });

    it('updates existing workflow file', async () => {
      const tool = createWorkflowFileTool();

      (mockAPI.getFileContent as ReturnType<typeof vi.fn>).mockResolvedValue({
        content: 'old content',
        sha: 'oldsha',
      });
      (mockAPI.createOrUpdateFile as ReturnType<typeof vi.fn>).mockResolvedValue({
        sha: 'newsha',
        path: '.github/workflows/ci.yml',
      });

      const result = await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          filename: 'ci.yml',
          content: workflowTemplates['pnpm-ci'],
        },
        context
      );

      expect(result.success).toBe(true);
      expect(result.action).toBe('updated');
      expect(mockAPI.createOrUpdateFile).toHaveBeenCalledWith(
        'testorg',
        'testrepo',
        '.github/workflows/ci.yml',
        workflowTemplates['pnpm-ci'],
        'Update workflow: ci.yml',
        undefined,
        'oldsha'
      );
    });

    it('uses custom commit message', async () => {
      const tool = createWorkflowFileTool();

      (mockAPI.getFileContent as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (mockAPI.createOrUpdateFile as ReturnType<typeof vi.fn>).mockResolvedValue({
        sha: 'abc123',
        path: '.github/workflows/ci.yml',
      });

      await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          filename: 'ci.yml',
          content: 'content',
          message: 'Custom commit message',
        },
        context
      );

      expect(mockAPI.createOrUpdateFile).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything(),
        'Custom commit message',
        undefined,
        undefined
      );
    });

    it('supports branch parameter', async () => {
      const tool = createWorkflowFileTool();

      (mockAPI.getFileContent as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (mockAPI.createOrUpdateFile as ReturnType<typeof vi.fn>).mockResolvedValue({
        sha: 'abc123',
        path: '.github/workflows/ci.yml',
      });

      await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          filename: 'ci.yml',
          content: 'content',
          branch: 'develop',
        },
        context
      );

      expect(mockAPI.getFileContent).toHaveBeenCalledWith(
        'testorg',
        'testrepo',
        '.github/workflows/ci.yml',
        'develop'
      );
    });
  });

  describe('createListWorkflowsTool', () => {
    it('lists workflows in repository', async () => {
      const tool = createListWorkflowsTool();
      const mockWorkflows: WorkflowFile[] = [
        {
          id: 1,
          name: 'CI',
          path: '.github/workflows/ci.yml',
          state: 'active',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: 2,
          name: 'Deploy',
          path: '.github/workflows/deploy.yml',
          state: 'active',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ];

      (mockAPI.listWorkflows as ReturnType<typeof vi.fn>).mockResolvedValue(mockWorkflows);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo' },
        context
      );

      expect(result.workflows).toEqual(mockWorkflows);
      expect(mockAPI.listWorkflows).toHaveBeenCalledWith('testorg', 'testrepo');
    });
  });

  describe('createTriggerWorkflowTool', () => {
    it('triggers workflow with default ref', async () => {
      const tool = createTriggerWorkflowTool();

      (mockAPI.triggerWorkflow as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          workflowId: 'ci.yml',
        },
        context
      );

      expect(result.success).toBe(true);
      expect(mockAPI.triggerWorkflow).toHaveBeenCalledWith(
        'testorg',
        'testrepo',
        'ci.yml',
        'main',
        undefined
      );
    });

    it('triggers workflow with custom ref and inputs', async () => {
      const tool = createTriggerWorkflowTool();

      (mockAPI.triggerWorkflow as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          workflowId: 123,
          ref: 'develop',
          inputs: { environment: 'staging' },
        },
        context
      );

      expect(result.success).toBe(true);
      expect(mockAPI.triggerWorkflow).toHaveBeenCalledWith(
        'testorg',
        'testrepo',
        123,
        'develop',
        { environment: 'staging' }
      );
    });
  });

  describe('createListWorkflowRunsTool', () => {
    it('lists workflow runs', async () => {
      const tool = createListWorkflowRunsTool();
      const mockRuns: WorkflowRun[] = [
        {
          id: 1,
          name: 'CI',
          status: 'completed',
          conclusion: 'success',
          workflowId: 1,
          headBranch: 'main',
          headSha: 'abc123',
          event: 'push',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          url: 'https://github.com/...',
          logsUrl: 'https://api.github.com/...',
        },
      ];

      (mockAPI.listWorkflowRuns as ReturnType<typeof vi.fn>).mockResolvedValue(mockRuns);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo' },
        context
      );

      expect(result.runs).toEqual(mockRuns);
    });

    it('filters by workflow, branch, and status', async () => {
      const tool = createListWorkflowRunsTool();

      (mockAPI.listWorkflowRuns as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await tool.execute(
        {
          owner: 'testorg',
          repo: 'testrepo',
          workflowId: 'ci.yml',
          branch: 'develop',
          status: 'completed',
          limit: 5,
        },
        context
      );

      expect(mockAPI.listWorkflowRuns).toHaveBeenCalledWith(
        'testorg',
        'testrepo',
        'ci.yml',
        { branch: 'develop', status: 'completed', perPage: 5 }
      );
    });
  });

  describe('createGetWorkflowRunStatusTool', () => {
    it('gets workflow run status', async () => {
      const tool = createGetWorkflowRunStatusTool();
      const mockRun: WorkflowRun = {
        id: 123,
        name: 'CI',
        status: 'completed',
        conclusion: 'success',
        workflowId: 1,
        headBranch: 'main',
        headSha: 'abc123',
        event: 'push',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        url: 'https://github.com/...',
        logsUrl: 'https://api.github.com/...',
      };

      (mockAPI.getWorkflowRun as ReturnType<typeof vi.fn>).mockResolvedValue(mockRun);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo', runId: 123 },
        context
      );

      expect(result.run).toEqual(mockRun);
      expect(result.jobs).toBeUndefined();
    });

    it('includes jobs when requested', async () => {
      const tool = createGetWorkflowRunStatusTool();
      const mockRun: WorkflowRun = {
        id: 123,
        name: 'CI',
        status: 'completed',
        conclusion: 'success',
        workflowId: 1,
        headBranch: 'main',
        headSha: 'abc123',
        event: 'push',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        url: 'https://github.com/...',
        logsUrl: 'https://api.github.com/...',
      };
      const mockJobs: WorkflowJob[] = [
        {
          id: 1,
          name: 'build',
          status: 'completed',
          conclusion: 'success',
          startedAt: '2024-01-01T00:00:00Z',
          completedAt: '2024-01-01T00:01:00Z',
          steps: [],
        },
      ];

      (mockAPI.getWorkflowRun as ReturnType<typeof vi.fn>).mockResolvedValue(mockRun);
      (mockAPI.listWorkflowJobs as ReturnType<typeof vi.fn>).mockResolvedValue(mockJobs);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo', runId: 123, includeJobs: true },
        context
      );

      expect(result.run).toEqual(mockRun);
      expect(result.jobs).toEqual(mockJobs);
    });
  });

  describe('createGetWorkflowLogsTool', () => {
    it('gets workflow logs', async () => {
      const tool = createGetWorkflowLogsTool();
      const mockLogs = 'Build started...\nTests passed!\nDeploy complete.';

      (mockAPI.getWorkflowLogs as ReturnType<typeof vi.fn>).mockResolvedValue(mockLogs);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo', runId: 123 },
        context
      );

      expect(result.logs).toBe(mockLogs);
      expect(mockAPI.getWorkflowLogs).toHaveBeenCalledWith('testorg', 'testrepo', 123);
    });
  });

  describe('createCancelWorkflowRunTool', () => {
    it('cancels workflow run', async () => {
      const tool = createCancelWorkflowRunTool();

      (mockAPI.cancelWorkflowRun as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo', runId: 123 },
        context
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('123');
      expect(mockAPI.cancelWorkflowRun).toHaveBeenCalledWith('testorg', 'testrepo', 123);
    });
  });

  describe('createRerunWorkflowTool', () => {
    it('re-runs workflow', async () => {
      const tool = createRerunWorkflowTool();

      (mockAPI.rerunWorkflow as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tool.execute(
        { owner: 'testorg', repo: 'testrepo', runId: 123 },
        context
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('123');
      expect(mockAPI.rerunWorkflow).toHaveBeenCalledWith('testorg', 'testrepo', 123);
    });
  });

  describe('getGitHubActionsTools', () => {
    it('returns all GitHub Actions tools', () => {
      const tools = getGitHubActionsTools();

      expect(tools.length).toBe(10);

      const names = tools.map((t) => t.name);
      expect(names).toContain('github_list_workflow_templates');
      expect(names).toContain('github_get_workflow_template');
      expect(names).toContain('github_create_workflow');
      expect(names).toContain('github_list_workflows');
      expect(names).toContain('github_trigger_workflow');
      expect(names).toContain('github_list_workflow_runs');
      expect(names).toContain('github_get_workflow_status');
      expect(names).toContain('github_get_workflow_logs');
      expect(names).toContain('github_cancel_workflow_run');
      expect(names).toContain('github_rerun_workflow');
    });
  });

  describe('registerGitHubActionsTools', () => {
    it('registers all tools with registry', () => {
      const registry = { register: vi.fn() };

      registerGitHubActionsTools(registry);

      expect(registry.register).toHaveBeenCalledTimes(10);
    });
  });
});
