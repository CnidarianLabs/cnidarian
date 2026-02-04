/**
 * Project Scaffolding Tools Tests
 *
 * Tests for creating new projects from templates.
 */

import { describe, it, expect, vi } from 'vitest';
import {
  createListTemplatesToolTool,
  createGetTemplateToolTool,
  createScaffoldProjectTool,
  getScaffoldTools,
  registerScaffoldTools,
  BUILT_IN_TEMPLATES,
  type ScaffoldToolContext,
  type ProjectTemplate,
} from '../../src/tools/scaffold';
import type { Workspace, CommandResult } from '../../src/tools/ide';

// ============================================================================
// Mock Implementations
// ============================================================================

function createMockWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'workspace-1',
    agentId: 'agent-1',
    name: 'Test Workspace',
    rootPath: '/workspaces/test',
    readFile: vi.fn().mockResolvedValue('file content'),
    writeFile: vi.fn().mockResolvedValue(undefined),
    editFile: vi.fn().mockResolvedValue(undefined),
    deleteFile: vi.fn().mockResolvedValue(undefined),
    listFiles: vi.fn().mockResolvedValue([]),
    exists: vi.fn().mockResolvedValue(true),
    runCommand: vi.fn().mockResolvedValue({
      stdout: '',
      stderr: '',
      exitCode: 0,
      timedOut: false,
    } as CommandResult),
    ...overrides,
  };
}

function createTestContext(
  workspace?: Workspace,
  templates?: Record<string, ProjectTemplate>
): () => ScaffoldToolContext {
  const ws = workspace || createMockWorkspace();
  const context: ScaffoldToolContext = {
    agentId: 'agent-1',
    workspaceId: 'workspace-1',
    getWorkspace: vi.fn().mockResolvedValue(ws),
    getTemplates: () => templates || BUILT_IN_TEMPLATES,
  };
  return () => context;
}

// ============================================================================
// Tests
// ============================================================================

describe('Scaffold Tools', () => {
  describe('BUILT_IN_TEMPLATES', () => {
    it('includes nextjs-app template', () => {
      expect(BUILT_IN_TEMPLATES['nextjs-app']).toBeDefined();
      expect(BUILT_IN_TEMPLATES['nextjs-app'].name).toBe('Next.js App');
    });

    it('includes express-api template', () => {
      expect(BUILT_IN_TEMPLATES['express-api']).toBeDefined();
      expect(BUILT_IN_TEMPLATES['express-api'].name).toBe('Express API');
    });

    it('includes typescript-lib template', () => {
      expect(BUILT_IN_TEMPLATES['typescript-lib']).toBeDefined();
      expect(BUILT_IN_TEMPLATES['typescript-lib'].name).toBe('TypeScript Library');
    });

    it('includes python-fastapi template', () => {
      expect(BUILT_IN_TEMPLATES['python-fastapi']).toBeDefined();
      expect(BUILT_IN_TEMPLATES['python-fastapi'].name).toBe('Python FastAPI');
    });

    it('all templates have required fields', () => {
      for (const [key, template] of Object.entries(BUILT_IN_TEMPLATES)) {
        expect(template.name).toBeTruthy();
        expect(template.description).toBeTruthy();
        expect(Object.keys(template.files).length).toBeGreaterThan(0);
      }
    });

    it('nextjs template has expected files', () => {
      const template = BUILT_IN_TEMPLATES['nextjs-app'];
      expect(template.files['package.json']).toBeDefined();
      expect(template.files['tsconfig.json']).toBeDefined();
      expect(template.files['src/app/page.tsx']).toBeDefined();
    });
  });

  describe('scaffold_list_templates', () => {
    it('lists all available templates', async () => {
      const getContext = createTestContext();
      const tool = createListTemplatesToolTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(result.templates).toHaveLength(4);
      expect(result.count).toBe(4);
    });

    it('returns template id, name, and description', async () => {
      const getContext = createTestContext();
      const tool = createListTemplatesToolTool(getContext);

      const result = await tool.execute({});

      const nextjs = result.templates.find((t: any) => t.id === 'nextjs-app');
      expect(nextjs).toBeDefined();
      expect(nextjs.name).toBe('Next.js App');
      expect(nextjs.description).toBeTruthy();
    });

    it('works with custom templates', async () => {
      const customTemplates: Record<string, ProjectTemplate> = {
        'custom-template': {
          name: 'Custom Template',
          description: 'A custom template',
          files: { 'index.ts': 'export {}' },
        },
      };
      const getContext = createTestContext(undefined, customTemplates);
      const tool = createListTemplatesToolTool(getContext);

      const result = await tool.execute({});

      expect(result.templates).toHaveLength(1);
      expect(result.templates[0].id).toBe('custom-template');
    });
  });

  describe('scaffold_get_template', () => {
    it('returns template details', async () => {
      const getContext = createTestContext();
      const tool = createGetTemplateToolTool(getContext);

      const result = await tool.execute({ template: 'nextjs-app' });

      expect(result.success).toBe(true);
      expect(result.id).toBe('nextjs-app');
      expect(result.name).toBe('Next.js App');
      expect(result.files).toContain('package.json');
      expect(result.files).toContain('tsconfig.json');
    });

    it('shows hasPostInstall flag', async () => {
      const getContext = createTestContext();
      const tool = createGetTemplateToolTool(getContext);

      const result = await tool.execute({ template: 'nextjs-app' });

      expect(result.hasPostInstall).toBe(true);
    });

    it('shows gitInit flag', async () => {
      const getContext = createTestContext();
      const tool = createGetTemplateToolTool(getContext);

      const result = await tool.execute({ template: 'typescript-lib' });

      expect(result.gitInit).toBe(true);
    });

    it('returns error for unknown template', async () => {
      const getContext = createTestContext();
      const tool = createGetTemplateToolTool(getContext);

      const result = await tool.execute({ template: 'nonexistent' });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
      expect(result.availableTemplates).toBeDefined();
    });
  });

  describe('scaffold_project', () => {
    it('creates project from template', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
      });

      expect(result.success).toBe(true);
      expect(result.projectName).toBe('my-lib');
      expect(result.template).toBe('typescript-lib');
    });

    it('creates project directory', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
      });

      expect(workspace.runCommand).toHaveBeenCalledWith('mkdir -p "my-lib"');
    });

    it('writes all template files', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
      });

      expect(result.filesCreated).toBeDefined();
      expect(result.filesCreated.length).toBeGreaterThan(0);
      expect(workspace.writeFile).toHaveBeenCalled();
    });

    it('substitutes projectName in files', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      await tool.execute({
        template: 'typescript-lib',
        projectName: 'awesome-lib',
      });

      const writeCalls = (workspace.writeFile as any).mock.calls;
      const packageJsonCall = writeCalls.find((c: any[]) => c[0].includes('package.json'));
      expect(packageJsonCall).toBeDefined();
      expect(packageJsonCall[1]).toContain('awesome-lib');
    });

    it('uses custom directory when provided', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
        directory: 'packages/my-lib',
      });

      expect(result.directory).toBe('packages/my-lib');
      expect(workspace.runCommand).toHaveBeenCalledWith('mkdir -p "packages/my-lib"');
    });

    it('runs post-install commands', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'nextjs-app',
        projectName: 'my-app',
      });

      expect(result.postInstallRan).toBe(true);
      const runCalls = (workspace.runCommand as any).mock.calls;
      const installCall = runCalls.find((c: any[]) => c[0].includes('npm install'));
      expect(installCall).toBeDefined();
    });

    it('skips post-install when skipInstall is true', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'nextjs-app',
        projectName: 'my-app',
        skipInstall: true,
      });

      expect(result.postInstallRan).toBe(false);
      const runCalls = (workspace.runCommand as any).mock.calls;
      const installCall = runCalls.find((c: any[]) => c[0].includes('npm install'));
      expect(installCall).toBeUndefined();
    });

    it('initializes git repository', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
        skipInstall: true,
      });

      expect(result.gitInitialized).toBe(true);
      const runCalls = (workspace.runCommand as any).mock.calls;
      const gitInitCall = runCalls.find((c: any[]) => c[0].includes('git init'));
      const gitAddCall = runCalls.find((c: any[]) => c[0].includes('git add'));
      const gitCommitCall = runCalls.find((c: any[]) => c[0].includes('git commit'));
      expect(gitInitCall).toBeDefined();
      expect(gitAddCall).toBeDefined();
      expect(gitCommitCall).toBeDefined();
    });

    it('skips git when skipGit is true', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
        skipInstall: true,
        skipGit: true,
      });

      expect(result.gitInitialized).toBe(false);
      const runCalls = (workspace.runCommand as any).mock.calls;
      const gitInitCall = runCalls.find((c: any[]) => c[0].includes('git init'));
      expect(gitInitCall).toBeUndefined();
    });

    it('returns error for unknown template', async () => {
      const getContext = createTestContext();
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'nonexistent',
        projectName: 'my-project',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('returns error on workspace failure', async () => {
      const workspace = createMockWorkspace({
        writeFile: vi.fn().mockRejectedValue(new Error('Permission denied')),
      });
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      const result = await tool.execute({
        template: 'typescript-lib',
        projectName: 'my-lib',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Permission denied');
    });

    it('creates nested directories for files', async () => {
      const workspace = createMockWorkspace();
      const getContext = createTestContext(workspace);
      const tool = createScaffoldProjectTool(getContext);

      await tool.execute({
        template: 'nextjs-app',
        projectName: 'my-app',
        skipInstall: true,
        skipGit: true,
      });

      const runCalls = (workspace.runCommand as any).mock.calls;
      const mkdirCalls = runCalls.filter((c: any[]) => c[0].includes('mkdir'));
      expect(mkdirCalls.length).toBeGreaterThan(1); // Project dir + src/app dir
    });
  });

  describe('getScaffoldTools', () => {
    it('returns all 3 scaffold tools', () => {
      const tools = getScaffoldTools(createTestContext());

      expect(tools).toHaveLength(3);
      expect(tools.map((t) => t.name)).toEqual([
        'scaffold_list_templates',
        'scaffold_get_template',
        'scaffold_project',
      ]);
    });

    it('all tools have valid definitions', () => {
      const tools = getScaffoldTools(createTestContext());

      for (const tool of tools) {
        expect(tool.name).toBeTruthy();
        expect(tool.description).toBeTruthy();
        expect(tool.parameters).toBeTruthy();
        expect(typeof tool.execute).toBe('function');
      }
    });
  });

  describe('registerScaffoldTools', () => {
    it('registers all scaffold tools with registry', () => {
      const registry = { register: vi.fn() };

      registerScaffoldTools(registry, createTestContext());

      expect(registry.register).toHaveBeenCalledTimes(3);
    });

    it('registers tools with correct names', () => {
      const registered: string[] = [];
      const registry = {
        register: vi.fn((tool: any) => registered.push(tool.name)),
      };

      registerScaffoldTools(registry, createTestContext());

      expect(registered).toContain('scaffold_list_templates');
      expect(registered).toContain('scaffold_get_template');
      expect(registered).toContain('scaffold_project');
    });
  });
});
