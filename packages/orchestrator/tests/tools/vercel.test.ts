/**
 * Tests for Vercel Deployment Tools
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createListProjectsTool,
  createGetProjectTool,
  createCreateProjectTool,
  createDeployTool,
  createListDeploymentsTool,
  createGetDeploymentTool,
  createCancelDeploymentTool,
  createSetEnvTool,
  createListEnvTool,
  createDeleteEnvTool,
  createAddDomainTool,
  createListDomainsTool,
  getVercelTools,
  registerVercelTools,
  type VercelAPI,
  type VercelToolContext,
  type VercelProject,
  type VercelDeployment,
  type VercelEnvVar,
} from '../../src/tools/vercel.js';

// Mock API
function createMockAPI(): VercelAPI {
  return {
    listProjects: vi.fn(),
    getProject: vi.fn(),
    createProject: vi.fn(),
    deleteProject: vi.fn(),
    listDeployments: vi.fn(),
    getDeployment: vi.fn(),
    createDeployment: vi.fn(),
    cancelDeployment: vi.fn(),
    deleteDeployment: vi.fn(),
    listEnvVars: vi.fn(),
    createEnvVar: vi.fn(),
    updateEnvVar: vi.fn(),
    deleteEnvVar: vi.fn(),
    listDomains: vi.fn(),
    addDomain: vi.fn(),
    removeDomain: vi.fn(),
  };
}

function createMockContext(api: VercelAPI): VercelToolContext {
  return {
    agentId: 'test-agent',
    getVercelAPI: () => api,
  };
}

describe('Vercel Tools', () => {
  let mockAPI: VercelAPI;
  let context: VercelToolContext;

  beforeEach(() => {
    mockAPI = createMockAPI();
    context = createMockContext(mockAPI);
  });

  describe('createListProjectsTool', () => {
    it('lists all projects', async () => {
      const tool = createListProjectsTool();
      const mockProjects: VercelProject[] = [
        {
          id: 'prj_1',
          name: 'my-app',
          framework: 'nextjs',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: 'prj_2',
          name: 'my-site',
          framework: 'static',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ];

      (mockAPI.listProjects as ReturnType<typeof vi.fn>).mockResolvedValue(mockProjects);

      const result = await tool.execute({}, context);

      expect(result.projects).toEqual(mockProjects);
      expect(mockAPI.listProjects).toHaveBeenCalled();
    });
  });

  describe('createGetProjectTool', () => {
    it('gets project by ID', async () => {
      const tool = createGetProjectTool();
      const mockProject: VercelProject = {
        id: 'prj_1',
        name: 'my-app',
        framework: 'nextjs',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      (mockAPI.getProject as ReturnType<typeof vi.fn>).mockResolvedValue(mockProject);

      const result = await tool.execute({ projectId: 'prj_1' }, context);

      expect(result.project).toEqual(mockProject);
      expect(mockAPI.getProject).toHaveBeenCalledWith('prj_1');
    });

    it('gets project by name', async () => {
      const tool = createGetProjectTool();

      (mockAPI.getProject as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'prj_1',
        name: 'my-app',
      });

      await tool.execute({ projectId: 'my-app' }, context);

      expect(mockAPI.getProject).toHaveBeenCalledWith('my-app');
    });
  });

  describe('createCreateProjectTool', () => {
    it('creates project with name only', async () => {
      const tool = createCreateProjectTool();
      const mockProject: VercelProject = {
        id: 'prj_new',
        name: 'new-project',
        framework: null,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      (mockAPI.createProject as ReturnType<typeof vi.fn>).mockResolvedValue(mockProject);

      const result = await tool.execute({ name: 'new-project' }, context);

      expect(result.project).toEqual(mockProject);
      expect(mockAPI.createProject).toHaveBeenCalledWith('new-project', undefined);
    });

    it('creates project with framework', async () => {
      const tool = createCreateProjectTool();

      (mockAPI.createProject as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'prj_new',
        name: 'next-app',
        framework: 'nextjs',
      });

      await tool.execute({ name: 'next-app', framework: 'nextjs' }, context);

      expect(mockAPI.createProject).toHaveBeenCalledWith('next-app', 'nextjs');
    });
  });

  describe('createDeployTool', () => {
    it('deploys with project ID', async () => {
      const tool = createDeployTool();
      const mockDeployment: VercelDeployment = {
        id: 'dpl_1',
        name: 'my-app',
        url: 'my-app-abc123.vercel.app',
        state: 'BUILDING',
        target: 'production',
        createdAt: '2024-01-01T00:00:00Z',
        buildingAt: '2024-01-01T00:00:01Z',
        readyAt: null,
        creator: { email: 'test@test.com', username: 'test' },
        inspectorUrl: 'https://vercel.com/...',
      };

      (mockAPI.createDeployment as ReturnType<typeof vi.fn>).mockResolvedValue(mockDeployment);

      const result = await tool.execute(
        { projectId: 'prj_1', target: 'production' },
        context
      );

      expect(result.deployment.id).toBe('dpl_1');
      expect(result.deployment.url).toBe('my-app-abc123.vercel.app');
      expect(result.deployment.state).toBe('BUILDING');
      expect(mockAPI.createDeployment).toHaveBeenCalledWith({
        projectId: 'prj_1',
        name: undefined,
        gitSource: undefined,
        target: 'production',
      });
    });

    it('deploys from Git source', async () => {
      const tool = createDeployTool();

      (mockAPI.createDeployment as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'dpl_2',
        name: 'my-repo',
        url: 'my-repo-xyz.vercel.app',
        state: 'QUEUED',
        target: 'preview',
        inspectorUrl: 'https://vercel.com/...',
      });

      await tool.execute(
        {
          gitSource: {
            type: 'github',
            owner: 'myorg',
            repo: 'myrepo',
            ref: 'develop',
          },
          target: 'preview',
        },
        context
      );

      expect(mockAPI.createDeployment).toHaveBeenCalledWith({
        projectId: undefined,
        name: undefined,
        gitSource: {
          type: 'github',
          owner: 'myorg',
          repo: 'myrepo',
          ref: 'develop',
        },
        target: 'preview',
      });
    });
  });

  describe('createListDeploymentsTool', () => {
    it('lists all deployments', async () => {
      const tool = createListDeploymentsTool();
      const mockDeployments: VercelDeployment[] = [
        {
          id: 'dpl_1',
          name: 'my-app',
          url: 'my-app.vercel.app',
          state: 'READY',
          target: 'production',
          createdAt: '2024-01-01T00:00:00Z',
          buildingAt: null,
          readyAt: '2024-01-01T00:01:00Z',
          creator: { email: 'test@test.com', username: 'test' },
          inspectorUrl: 'https://vercel.com/...',
        },
      ];

      (mockAPI.listDeployments as ReturnType<typeof vi.fn>).mockResolvedValue(mockDeployments);

      const result = await tool.execute({}, context);

      expect(result.deployments).toEqual(mockDeployments);
    });

    it('filters by project, target, and state', async () => {
      const tool = createListDeploymentsTool();

      (mockAPI.listDeployments as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await tool.execute(
        {
          projectId: 'prj_1',
          limit: 5,
          target: 'production',
          state: 'READY',
        },
        context
      );

      expect(mockAPI.listDeployments).toHaveBeenCalledWith('prj_1', {
        limit: 5,
        target: 'production',
        state: 'READY',
      });
    });
  });

  describe('createGetDeploymentTool', () => {
    it('gets deployment details', async () => {
      const tool = createGetDeploymentTool();
      const mockDeployment: VercelDeployment = {
        id: 'dpl_1',
        name: 'my-app',
        url: 'my-app.vercel.app',
        state: 'READY',
        target: 'production',
        createdAt: '2024-01-01T00:00:00Z',
        buildingAt: '2024-01-01T00:00:01Z',
        readyAt: '2024-01-01T00:01:00Z',
        creator: { email: 'test@test.com', username: 'test' },
        inspectorUrl: 'https://vercel.com/...',
      };

      (mockAPI.getDeployment as ReturnType<typeof vi.fn>).mockResolvedValue(mockDeployment);

      const result = await tool.execute({ deploymentId: 'dpl_1' }, context);

      expect(result.deployment).toEqual(mockDeployment);
      expect(mockAPI.getDeployment).toHaveBeenCalledWith('dpl_1');
    });
  });

  describe('createCancelDeploymentTool', () => {
    it('cancels deployment', async () => {
      const tool = createCancelDeploymentTool();

      (mockAPI.cancelDeployment as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tool.execute({ deploymentId: 'dpl_1' }, context);

      expect(result.success).toBe(true);
      expect(result.message).toContain('dpl_1');
      expect(mockAPI.cancelDeployment).toHaveBeenCalledWith('dpl_1');
    });
  });

  describe('createSetEnvTool', () => {
    it('sets environment variable', async () => {
      const tool = createSetEnvTool();
      const mockEnvVar: VercelEnvVar = {
        id: 'env_1',
        key: 'API_KEY',
        value: 'secret123',
        target: ['production', 'preview'],
        type: 'encrypted',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      (mockAPI.createEnvVar as ReturnType<typeof vi.fn>).mockResolvedValue(mockEnvVar);

      const result = await tool.execute(
        {
          projectId: 'prj_1',
          key: 'API_KEY',
          value: 'secret123',
          target: ['production', 'preview'],
        },
        context
      );

      expect(result.success).toBe(true);
      expect(result.envVar.key).toBe('API_KEY');
      expect(mockAPI.createEnvVar).toHaveBeenCalledWith(
        'prj_1',
        'API_KEY',
        'secret123',
        ['production', 'preview'],
        'encrypted'
      );
    });

    it('sets environment variable with custom type', async () => {
      const tool = createSetEnvTool();

      (mockAPI.createEnvVar as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'env_1',
        key: 'DEBUG',
        value: 'true',
        target: ['development'],
        type: 'plain',
      });

      await tool.execute(
        {
          projectId: 'prj_1',
          key: 'DEBUG',
          value: 'true',
          target: ['development'],
          type: 'plain',
        },
        context
      );

      expect(mockAPI.createEnvVar).toHaveBeenCalledWith(
        'prj_1',
        'DEBUG',
        'true',
        ['development'],
        'plain'
      );
    });
  });

  describe('createListEnvTool', () => {
    it('lists env vars with masked values', async () => {
      const tool = createListEnvTool();
      const mockEnvVars: VercelEnvVar[] = [
        {
          id: 'env_1',
          key: 'API_KEY',
          value: 'sk_live_abc123xyz789',
          target: ['production'],
          type: 'encrypted',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: 'env_2',
          key: 'DEBUG',
          value: 'true',
          target: ['development'],
          type: 'plain',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ];

      (mockAPI.listEnvVars as ReturnType<typeof vi.fn>).mockResolvedValue(mockEnvVars);

      const result = await tool.execute({ projectId: 'prj_1' }, context);

      expect(result.envVars).toHaveLength(2);
      expect(result.envVars[0].key).toBe('API_KEY');
      expect(result.envVars[0].value).toBe('****z789'); // Masked
      expect(result.envVars[1].value).toBe('****'); // Short value fully masked
    });
  });

  describe('createDeleteEnvTool', () => {
    it('deletes environment variable', async () => {
      const tool = createDeleteEnvTool();

      (mockAPI.deleteEnvVar as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tool.execute(
        { projectId: 'prj_1', envId: 'env_1' },
        context
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('env_1');
      expect(mockAPI.deleteEnvVar).toHaveBeenCalledWith('prj_1', 'env_1');
    });
  });

  describe('createAddDomainTool', () => {
    it('adds domain to project', async () => {
      const tool = createAddDomainTool();

      (mockAPI.addDomain as ReturnType<typeof vi.fn>).mockResolvedValue({
        name: 'example.com',
        verified: false,
      });

      const result = await tool.execute(
        { projectId: 'prj_1', domain: 'example.com' },
        context
      );

      expect(result.success).toBe(true);
      expect(result.domain).toBe('example.com');
      expect(result.verified).toBe(false);
      expect(mockAPI.addDomain).toHaveBeenCalledWith('prj_1', 'example.com');
    });
  });

  describe('createListDomainsTool', () => {
    it('lists domains for project', async () => {
      const tool = createListDomainsTool();
      const mockDomains = [
        { name: 'example.com', verified: true },
        { name: 'www.example.com', verified: true },
        { name: 'staging.example.com', verified: false },
      ];

      (mockAPI.listDomains as ReturnType<typeof vi.fn>).mockResolvedValue(mockDomains);

      const result = await tool.execute({ projectId: 'prj_1' }, context);

      expect(result.domains).toEqual(mockDomains);
      expect(mockAPI.listDomains).toHaveBeenCalledWith('prj_1');
    });
  });

  describe('getVercelTools', () => {
    it('returns all Vercel tools', () => {
      const tools = getVercelTools();

      expect(tools.length).toBe(12);

      const names = tools.map((t) => t.name);
      expect(names).toContain('vercel_list_projects');
      expect(names).toContain('vercel_get_project');
      expect(names).toContain('vercel_create_project');
      expect(names).toContain('vercel_deploy');
      expect(names).toContain('vercel_list_deployments');
      expect(names).toContain('vercel_get_deployment');
      expect(names).toContain('vercel_cancel_deployment');
      expect(names).toContain('vercel_set_env');
      expect(names).toContain('vercel_list_env');
      expect(names).toContain('vercel_delete_env');
      expect(names).toContain('vercel_add_domain');
      expect(names).toContain('vercel_list_domains');
    });
  });

  describe('registerVercelTools', () => {
    it('registers all tools with registry', () => {
      const registry = { register: vi.fn() };

      registerVercelTools(registry);

      expect(registry.register).toHaveBeenCalledTimes(12);
    });
  });
});
