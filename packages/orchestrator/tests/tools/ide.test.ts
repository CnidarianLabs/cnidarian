/**
 * IDE Tools Tests
 *
 * Tests for workspace management, file operations, and terminal execution tools.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createIDEReadFileTool,
  createIDEWriteFileTool,
  createIDEEditFileTool,
  createIDEDeleteFileTool,
  createIDEListFilesTool,
  createIDEExistsTool,
  createIDERunCommandTool,
  createIDESearchFilesTool,
  createIDECreateDirectoryTool,
  getIDETools,
  registerIDETools,
  type IDEToolContext,
  type Workspace,
  type WorkspaceManager,
  type FileInfo,
  type CommandResult,
} from '../../src/tools/ide';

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
    listFiles: vi.fn().mockResolvedValue([
      { name: 'file1.ts', path: 'file1.ts', isDirectory: false, size: 100, modifiedAt: new Date() },
      { name: 'src', path: 'src', isDirectory: true, size: 0, modifiedAt: new Date() },
    ] as FileInfo[]),
    exists: vi.fn().mockResolvedValue(true),
    runCommand: vi.fn().mockResolvedValue({
      stdout: 'command output',
      stderr: '',
      exitCode: 0,
      timedOut: false,
    } as CommandResult),
    ...overrides,
  };
}

function createMockWorkspaceManager(
  workspace?: Workspace
): WorkspaceManager & { mockWorkspace: Workspace } {
  const mockWorkspace = workspace || createMockWorkspace();

  return {
    mockWorkspace,
    createWorkspace: vi.fn().mockResolvedValue(mockWorkspace),
    getWorkspace: vi.fn().mockReturnValue(mockWorkspace),
    listWorkspaces: vi.fn().mockReturnValue([
      { id: mockWorkspace.id, name: mockWorkspace.name, agentId: mockWorkspace.agentId },
    ]),
    destroyWorkspace: vi.fn().mockResolvedValue(undefined),
  };
}

function createTestContext(
  overrides: Partial<IDEToolContext> = {}
): () => IDEToolContext {
  const manager = createMockWorkspaceManager();
  const context: IDEToolContext = {
    agentId: 'agent-1',
    workspaceManager: manager,
    workspaceId: 'workspace-1',
    ...overrides,
  };

  return () => context;
}

// ============================================================================
// Tests
// ============================================================================

describe('IDE Tools', () => {
  describe('ide_read_file', () => {
    it('reads file contents successfully', async () => {
      const getContext = createTestContext();
      const tool = createIDEReadFileTool(getContext);

      const result = await tool.execute({ path: 'src/index.ts' });

      expect(result.success).toBe(true);
      expect(result.path).toBe('src/index.ts');
      expect(result.content).toBe('file content');
      expect(result.length).toBe(12);
    });

    it('returns error when file read fails', async () => {
      const mockWorkspace = createMockWorkspace({
        readFile: vi.fn().mockRejectedValue(new Error('File not found')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEReadFileTool(getContext);

      const result = await tool.execute({ path: 'nonexistent.ts' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('File not found');
    });

    it('has correct tool definition', () => {
      const tool = createIDEReadFileTool(createTestContext());

      expect(tool.name).toBe('ide_read_file');
      expect(tool.description).toContain('Read');
    });
  });

  describe('ide_write_file', () => {
    it('writes file contents successfully', async () => {
      const getContext = createTestContext();
      const tool = createIDEWriteFileTool(getContext);

      const result = await tool.execute({
        path: 'src/new.ts',
        content: 'console.log("hello");',
      });

      expect(result.success).toBe(true);
      expect(result.path).toBe('src/new.ts');
      expect(result.bytesWritten).toBe(21);
    });

    it('calls workspace writeFile with correct arguments', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEWriteFileTool(getContext);

      await tool.execute({ path: 'test.ts', content: 'content' });

      expect(mockWorkspace.writeFile).toHaveBeenCalledWith('test.ts', 'content');
    });

    it('returns error when write fails', async () => {
      const mockWorkspace = createMockWorkspace({
        writeFile: vi.fn().mockRejectedValue(new Error('Permission denied')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEWriteFileTool(getContext);

      const result = await tool.execute({ path: 'readonly.ts', content: 'x' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Permission denied');
    });
  });

  describe('ide_edit_file', () => {
    it('edits file successfully', async () => {
      const getContext = createTestContext();
      const tool = createIDEEditFileTool(getContext);

      const result = await tool.execute({
        path: 'src/index.ts',
        oldText: 'old code',
        newText: 'new code',
      });

      expect(result.success).toBe(true);
      expect(result.replaced).toBe('old code');
      expect(result.with).toBe('new code');
    });

    it('passes replaceAll option to workspace', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEEditFileTool(getContext);

      await tool.execute({
        path: 'test.ts',
        oldText: 'foo',
        newText: 'bar',
        replaceAll: true,
      });

      expect(mockWorkspace.editFile).toHaveBeenCalledWith(
        'test.ts',
        { old: 'foo', new: 'bar' },
        { replaceAll: true }
      );
    });

    it('returns error when edit fails', async () => {
      const mockWorkspace = createMockWorkspace({
        editFile: vi.fn().mockRejectedValue(new Error('Text not found')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEEditFileTool(getContext);

      const result = await tool.execute({
        path: 'test.ts',
        oldText: 'missing',
        newText: 'new',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Text not found');
    });
  });

  describe('ide_delete_file', () => {
    it('deletes file successfully', async () => {
      const getContext = createTestContext();
      const tool = createIDEDeleteFileTool(getContext);

      const result = await tool.execute({ path: 'temp.ts' });

      expect(result.success).toBe(true);
      expect(result.path).toBe('temp.ts');
      expect(result.message).toContain('trash');
    });

    it('calls workspace deleteFile', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEDeleteFileTool(getContext);

      await tool.execute({ path: 'delete-me.ts' });

      expect(mockWorkspace.deleteFile).toHaveBeenCalledWith('delete-me.ts');
    });

    it('returns error when delete fails', async () => {
      const mockWorkspace = createMockWorkspace({
        deleteFile: vi.fn().mockRejectedValue(new Error('File in use')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEDeleteFileTool(getContext);

      const result = await tool.execute({ path: 'locked.ts' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('File in use');
    });
  });

  describe('ide_list_files', () => {
    it('lists files in directory', async () => {
      const getContext = createTestContext();
      const tool = createIDEListFilesTool(getContext);

      const result = await tool.execute({});

      expect(result.success).toBe(true);
      expect(result.directory).toBe('.');
      expect(result.files).toHaveLength(2);
      expect(result.count).toBe(2);
    });

    it('lists files in specific directory', async () => {
      const mockWorkspace = createMockWorkspace({
        listFiles: vi.fn().mockResolvedValue([
          { name: 'app.tsx', path: 'src/app.tsx', isDirectory: false, size: 500, modifiedAt: new Date() },
        ]),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEListFilesTool(getContext);

      const result = await tool.execute({ directory: 'src' });

      expect(result.success).toBe(true);
      expect(result.directory).toBe('src');
      expect(mockWorkspace.listFiles).toHaveBeenCalledWith('src');
    });

    it('returns file properties', async () => {
      const getContext = createTestContext();
      const tool = createIDEListFilesTool(getContext);

      const result = await tool.execute({});

      expect(result.files[0]).toHaveProperty('name');
      expect(result.files[0]).toHaveProperty('path');
      expect(result.files[0]).toHaveProperty('isDirectory');
      expect(result.files[0]).toHaveProperty('size');
    });

    it('returns error when list fails', async () => {
      const mockWorkspace = createMockWorkspace({
        listFiles: vi.fn().mockRejectedValue(new Error('Directory not found')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEListFilesTool(getContext);

      const result = await tool.execute({ directory: 'nonexistent' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Directory not found');
    });
  });

  describe('ide_exists', () => {
    it('returns true for existing file', async () => {
      const getContext = createTestContext();
      const tool = createIDEExistsTool(getContext);

      const result = await tool.execute({ path: 'src/index.ts' });

      expect(result.exists).toBe(true);
      expect(result.path).toBe('src/index.ts');
    });

    it('returns false for non-existing file', async () => {
      const mockWorkspace = createMockWorkspace({
        exists: vi.fn().mockResolvedValue(false),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEExistsTool(getContext);

      const result = await tool.execute({ path: 'missing.ts' });

      expect(result.exists).toBe(false);
    });

    it('returns false with error on exception', async () => {
      const mockWorkspace = createMockWorkspace({
        exists: vi.fn().mockRejectedValue(new Error('Access denied')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEExistsTool(getContext);

      const result = await tool.execute({ path: 'secret.ts' });

      expect(result.exists).toBe(false);
      expect(result.error).toBe('Access denied');
    });
  });

  describe('ide_run_command', () => {
    it('runs command successfully', async () => {
      const getContext = createTestContext();
      const tool = createIDERunCommandTool(getContext);

      const result = await tool.execute({ command: 'npm test' });

      expect(result.success).toBe(true);
      expect(result.command).toBe('npm test');
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toBe('command output');
      expect(result.stderr).toBe('');
      expect(result.timedOut).toBe(false);
    });

    it('passes timeout and env options', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDERunCommandTool(getContext);

      await tool.execute({
        command: 'npm build',
        timeout: 60000,
        env: { NODE_ENV: 'production' },
      });

      expect(mockWorkspace.runCommand).toHaveBeenCalledWith('npm build', {
        timeout: 60000,
        env: { NODE_ENV: 'production' },
      });
    });

    it('returns failure for non-zero exit code', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockResolvedValue({
          stdout: '',
          stderr: 'Error: test failed',
          exitCode: 1,
          timedOut: false,
        }),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDERunCommandTool(getContext);

      const result = await tool.execute({ command: 'npm test' });

      expect(result.success).toBe(false);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toBe('Error: test failed');
    });

    it('handles timeout', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockResolvedValue({
          stdout: '',
          stderr: '',
          exitCode: 124,
          timedOut: true,
        }),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDERunCommandTool(getContext);

      const result = await tool.execute({ command: 'sleep 100', timeout: 1000 });

      expect(result.success).toBe(false);
      expect(result.timedOut).toBe(true);
    });

    it('returns error on exception', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockRejectedValue(new Error('Command not allowed')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDERunCommandTool(getContext);

      const result = await tool.execute({ command: 'rm -rf /' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Command not allowed');
    });
  });

  describe('ide_search_files', () => {
    it('searches by filename', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockResolvedValue({
          stdout: 'src/index.ts\nsrc/utils.ts\n',
          stderr: '',
          exitCode: 0,
          timedOut: false,
        }),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDESearchFilesTool(getContext);

      const result = await tool.execute({ query: '.ts', type: 'filename' });

      expect(result.success).toBe(true);
      expect(result.type).toBe('filename');
      expect(result.files).toContain('src/index.ts');
      expect(result.files).toContain('src/utils.ts');
      expect(result.count).toBe(2);
    });

    it('searches by content', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockResolvedValue({
          stdout: 'src/api.ts\nsrc/client.ts\n',
          stderr: '',
          exitCode: 0,
          timedOut: false,
        }),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDESearchFilesTool(getContext);

      const result = await tool.execute({ query: 'export function', type: 'content' });

      expect(result.success).toBe(true);
      expect(result.type).toBe('content');
      expect(result.files).toHaveLength(2);
    });

    it('respects maxResults option', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDESearchFilesTool(getContext);

      await tool.execute({ query: 'test', type: 'filename', maxResults: 10 });

      const command = (mockWorkspace.runCommand as any).mock.calls[0][0];
      expect(command).toContain('head -10');
    });

    it('returns error on search failure', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockRejectedValue(new Error('Search failed')),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDESearchFilesTool(getContext);

      const result = await tool.execute({ query: 'test', type: 'filename' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Search failed');
    });
  });

  describe('ide_create_directory', () => {
    it('creates directory successfully', async () => {
      const getContext = createTestContext();
      const tool = createIDECreateDirectoryTool(getContext);

      const result = await tool.execute({ path: 'src/components' });

      expect(result.success).toBe(true);
      expect(result.path).toBe('src/components');
    });

    it('calls mkdir -p command', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDECreateDirectoryTool(getContext);

      await tool.execute({ path: 'new/nested/dir' });

      expect(mockWorkspace.runCommand).toHaveBeenCalledWith('mkdir -p "new/nested/dir"');
    });

    it('returns error when mkdir fails', async () => {
      const mockWorkspace = createMockWorkspace({
        runCommand: vi.fn().mockResolvedValue({
          stdout: '',
          stderr: 'Permission denied',
          exitCode: 1,
          timedOut: false,
        }),
      });
      const manager = createMockWorkspaceManager(mockWorkspace);
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDECreateDirectoryTool(getContext);

      const result = await tool.execute({ path: '/root/forbidden' });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Permission denied');
    });
  });

  describe('Workspace Resolution', () => {
    it('uses existing workspace by ID', async () => {
      const manager = createMockWorkspaceManager();
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: 'workspace-1',
      });
      const tool = createIDEReadFileTool(getContext);

      await tool.execute({ path: 'test.ts' });

      expect(manager.getWorkspace).toHaveBeenCalledWith('workspace-1');
      expect(manager.createWorkspace).not.toHaveBeenCalled();
    });

    it('uses first workspace for agent when no ID provided', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager: any = {
        getWorkspace: vi.fn().mockImplementation((id: string) => {
          if (id === 'existing-ws') return mockWorkspace;
          return undefined;
        }),
        listWorkspaces: vi.fn().mockReturnValue([
          { id: 'existing-ws', name: 'Workspace', agentId: 'agent-1' },
        ]),
        createWorkspace: vi.fn().mockResolvedValue(mockWorkspace),
        destroyWorkspace: vi.fn(),
      };
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: undefined,
      });
      const tool = createIDEReadFileTool(getContext);

      await tool.execute({ path: 'test.ts' });

      expect(manager.listWorkspaces).toHaveBeenCalledWith('agent-1');
      expect(manager.getWorkspace).toHaveBeenCalledWith('existing-ws');
      expect(manager.createWorkspace).not.toHaveBeenCalled();
    });

    it('creates new workspace when none exist', async () => {
      const mockWorkspace = createMockWorkspace();
      const manager: any = {
        getWorkspace: vi.fn().mockReturnValue(undefined),
        listWorkspaces: vi.fn().mockReturnValue([]),
        createWorkspace: vi.fn().mockResolvedValue(mockWorkspace),
        destroyWorkspace: vi.fn(),
      };
      const getContext = () => ({
        agentId: 'agent-1',
        workspaceManager: manager,
        workspaceId: undefined,
      });
      const tool = createIDEReadFileTool(getContext);

      await tool.execute({ path: 'test.ts' });

      expect(manager.createWorkspace).toHaveBeenCalledWith('agent-1');
    });
  });

  describe('getIDETools', () => {
    it('returns all 9 IDE tools', () => {
      const tools = getIDETools(createTestContext());

      expect(tools).toHaveLength(9);
      expect(tools.map((t) => t.name)).toEqual([
        'ide_read_file',
        'ide_write_file',
        'ide_edit_file',
        'ide_delete_file',
        'ide_list_files',
        'ide_exists',
        'ide_run_command',
        'ide_search_files',
        'ide_create_directory',
      ]);
    });

    it('all tools have valid definitions', () => {
      const tools = getIDETools(createTestContext());

      for (const tool of tools) {
        expect(tool.name).toBeTruthy();
        expect(tool.description).toBeTruthy();
        expect(tool.parameters).toBeTruthy();
        expect(typeof tool.execute).toBe('function');
      }
    });
  });

  describe('registerIDETools', () => {
    it('registers all IDE tools with registry', () => {
      const registry = { register: vi.fn() };

      registerIDETools(registry, createTestContext());

      expect(registry.register).toHaveBeenCalledTimes(9);
    });

    it('registers tools with correct names', () => {
      const registered: string[] = [];
      const registry = {
        register: vi.fn((tool: any) => registered.push(tool.name)),
      };

      registerIDETools(registry, createTestContext());

      expect(registered).toContain('ide_read_file');
      expect(registered).toContain('ide_write_file');
      expect(registered).toContain('ide_run_command');
    });
  });
});
