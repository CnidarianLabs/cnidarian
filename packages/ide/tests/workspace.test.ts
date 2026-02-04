/**
 * Workspace Manager Tests
 *
 * TDD: RED phase - these tests should fail initially
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WorkspaceManager } from '../src/workspace.js';
import { IDEError, IDEErrorCode } from '../src/types.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

describe('WorkspaceManager', () => {
  let manager: WorkspaceManager;
  let testBaseDir: string;

  beforeEach(() => {
    // Create a unique temp directory for each test
    testBaseDir = path.join(os.tmpdir(), `cnidarian-ide-test-${Date.now()}`);
    fs.mkdirSync(testBaseDir, { recursive: true });

    manager = new WorkspaceManager({
      baseDir: testBaseDir,
      timeoutMs: 60000, // 1 minute for tests
    });
  });

  afterEach(async () => {
    // Clean up all workspaces
    await manager.cleanup();

    // Remove test directory
    if (fs.existsSync(testBaseDir)) {
      fs.rmSync(testBaseDir, { recursive: true, force: true });
    }
  });

  // ==========================================================================
  // createWorkspace Tests
  // ==========================================================================

  describe('createWorkspace', () => {
    it('creates a workspace with unique ID', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(workspace.id).toBeDefined();
      expect(workspace.id.length).toBeGreaterThan(0);
    });

    it('creates a workspace with correct agent ID', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(workspace.agentId).toBe('agent-1');
    });

    it('creates a workspace with correct name', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(workspace.name).toBe('my-project');
    });

    it('creates the workspace directory', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(fs.existsSync(workspace.rootPath)).toBe(true);
      expect(fs.statSync(workspace.rootPath).isDirectory()).toBe(true);
    });

    it('creates workspaces with unique IDs', async () => {
      const ws1 = await manager.createWorkspace('agent-1', 'project-1');
      const ws2 = await manager.createWorkspace('agent-1', 'project-2');

      expect(ws1.id).not.toBe(ws2.id);
    });

    it('sets createdAt timestamp', async () => {
      const before = new Date();
      const workspace = await manager.createWorkspace('agent-1', 'my-project');
      const after = new Date();

      expect(workspace.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(workspace.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('sets isActive to true', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(workspace.isActive).toBe(true);
    });

    it('allows same name for different agents', async () => {
      const ws1 = await manager.createWorkspace('agent-1', 'shared-name');
      const ws2 = await manager.createWorkspace('agent-2', 'shared-name');

      expect(ws1.id).not.toBe(ws2.id);
      expect(ws1.agentId).toBe('agent-1');
      expect(ws2.agentId).toBe('agent-2');
    });
  });

  // ==========================================================================
  // getWorkspace Tests
  // ==========================================================================

  describe('getWorkspace', () => {
    it('returns existing workspace', async () => {
      const created = await manager.createWorkspace('agent-1', 'my-project');
      const retrieved = manager.getWorkspace(created.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.agentId).toBe('agent-1');
      expect(retrieved?.name).toBe('my-project');
    });

    it('returns undefined for unknown workspace', () => {
      const workspace = manager.getWorkspace('unknown-id');

      expect(workspace).toBeUndefined();
    });

    it('updates lastActivityAt on access', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');
      const firstActivity = workspace.lastActivityAt;

      // Wait a bit
      await new Promise((r) => setTimeout(r, 10));

      const retrieved = manager.getWorkspace(workspace.id);

      expect(retrieved?.lastActivityAt.getTime()).toBeGreaterThan(
        firstActivity.getTime()
      );
    });
  });

  // ==========================================================================
  // destroyWorkspace Tests
  // ==========================================================================

  describe('destroyWorkspace', () => {
    it('removes workspace from tracking', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');
      await manager.destroyWorkspace(workspace.id);

      const retrieved = manager.getWorkspace(workspace.id);
      expect(retrieved).toBeUndefined();
    });

    it('removes workspace directory', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');
      const rootPath = workspace.rootPath;

      expect(fs.existsSync(rootPath)).toBe(true);

      await manager.destroyWorkspace(workspace.id);

      expect(fs.existsSync(rootPath)).toBe(false);
    });

    it('handles already-destroyed workspace gracefully', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');
      await manager.destroyWorkspace(workspace.id);

      // Second destroy should not throw
      await expect(manager.destroyWorkspace(workspace.id)).resolves.not.toThrow();
    });

    it('marks workspace as inactive before deletion', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      await manager.destroyWorkspace(workspace.id);

      expect(workspace.isActive).toBe(false);
    });
  });

  // ==========================================================================
  // listWorkspaces Tests
  // ==========================================================================

  describe('listWorkspaces', () => {
    it('returns empty array when no workspaces', () => {
      const workspaces = manager.listWorkspaces('agent-1');

      expect(workspaces).toEqual([]);
    });

    it('returns all workspaces for agent', async () => {
      await manager.createWorkspace('agent-1', 'project-1');
      await manager.createWorkspace('agent-1', 'project-2');
      await manager.createWorkspace('agent-2', 'project-3');

      const workspaces = manager.listWorkspaces('agent-1');

      expect(workspaces).toHaveLength(2);
      expect(workspaces.map((w) => w.name)).toContain('project-1');
      expect(workspaces.map((w) => w.name)).toContain('project-2');
    });

    it('excludes destroyed workspaces', async () => {
      const ws1 = await manager.createWorkspace('agent-1', 'project-1');
      await manager.createWorkspace('agent-1', 'project-2');

      await manager.destroyWorkspace(ws1.id);

      const workspaces = manager.listWorkspaces('agent-1');

      expect(workspaces).toHaveLength(1);
      expect(workspaces[0].name).toBe('project-2');
    });

    it('only returns workspaces for specified agent', async () => {
      await manager.createWorkspace('agent-1', 'project-1');
      await manager.createWorkspace('agent-2', 'project-2');

      const workspaces = manager.listWorkspaces('agent-1');

      expect(workspaces).toHaveLength(1);
      expect(workspaces[0].agentId).toBe('agent-1');
    });
  });

  // ==========================================================================
  // Isolation Tests
  // ==========================================================================

  describe('workspace isolation', () => {
    it('workspaces have separate directories', async () => {
      const ws1 = await manager.createWorkspace('agent-1', 'project-1');
      const ws2 = await manager.createWorkspace('agent-1', 'project-2');

      expect(ws1.rootPath).not.toBe(ws2.rootPath);
    });

    it('files in one workspace are not visible in another', async () => {
      const ws1 = await manager.createWorkspace('agent-1', 'project-1');
      const ws2 = await manager.createWorkspace('agent-1', 'project-2');

      // Create file in ws1
      const testFile = path.join(ws1.rootPath, 'test.txt');
      fs.writeFileSync(testFile, 'hello');

      // File should exist in ws1
      expect(fs.existsSync(testFile)).toBe(true);

      // File should NOT exist in ws2
      const ws2File = path.join(ws2.rootPath, 'test.txt');
      expect(fs.existsSync(ws2File)).toBe(false);
    });
  });

  // ==========================================================================
  // Path Traversal Protection Tests
  // ==========================================================================

  describe('path traversal protection', () => {
    it('validates path stays within workspace', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(manager.isPathSafe(workspace.id, 'file.txt')).toBe(true);
      expect(manager.isPathSafe(workspace.id, 'subdir/file.txt')).toBe(true);
    });

    it('rejects path traversal with ../', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(manager.isPathSafe(workspace.id, '../file.txt')).toBe(false);
      expect(manager.isPathSafe(workspace.id, 'subdir/../../file.txt')).toBe(false);
    });

    it('rejects absolute paths', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(manager.isPathSafe(workspace.id, '/etc/passwd')).toBe(false);
      expect(manager.isPathSafe(workspace.id, '/home/user/file.txt')).toBe(false);
    });

    it('returns false for unknown workspace', () => {
      expect(manager.isPathSafe('unknown-id', 'file.txt')).toBe(false);
    });

    it('resolves safe path to absolute path within workspace', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      const resolved = manager.resolvePath(workspace.id, 'subdir/file.txt');

      expect(resolved).toBe(path.join(workspace.rootPath, 'subdir/file.txt'));
    });

    it('throws IDEError on unsafe path resolution', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project');

      expect(() => manager.resolvePath(workspace.id, '../escape.txt')).toThrow(IDEError);
      expect(() => manager.resolvePath(workspace.id, '../escape.txt')).toThrow(
        expect.objectContaining({ code: IDEErrorCode.PATH_TRAVERSAL })
      );
    });
  });

  // ==========================================================================
  // Cleanup Tests
  // ==========================================================================

  describe('cleanup', () => {
    it('destroys all workspaces', async () => {
      await manager.createWorkspace('agent-1', 'project-1');
      await manager.createWorkspace('agent-2', 'project-2');

      await manager.cleanup();

      expect(manager.listWorkspaces('agent-1')).toHaveLength(0);
      expect(manager.listWorkspaces('agent-2')).toHaveLength(0);
    });

    it('removes all workspace directories', async () => {
      const ws1 = await manager.createWorkspace('agent-1', 'project-1');
      const ws2 = await manager.createWorkspace('agent-2', 'project-2');
      const path1 = ws1.rootPath;
      const path2 = ws2.rootPath;

      await manager.cleanup();

      expect(fs.existsSync(path1)).toBe(false);
      expect(fs.existsSync(path2)).toBe(false);
    });
  });

  // ==========================================================================
  // Edge Cases
  // ==========================================================================

  describe('edge cases', () => {
    it('handles workspace name with special characters', async () => {
      const workspace = await manager.createWorkspace('agent-1', 'my-project_v2.0');

      expect(workspace.name).toBe('my-project_v2.0');
      expect(fs.existsSync(workspace.rootPath)).toBe(true);
    });

    it('handles empty agent ID gracefully', async () => {
      const workspace = await manager.createWorkspace('', 'project');

      expect(workspace.agentId).toBe('');
    });

    it('handles empty workspace name gracefully', async () => {
      const workspace = await manager.createWorkspace('agent-1', '');

      expect(workspace.name).toBe('');
      expect(fs.existsSync(workspace.rootPath)).toBe(true);
    });
  });
});
