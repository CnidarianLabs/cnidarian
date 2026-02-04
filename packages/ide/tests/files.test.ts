/**
 * File Operations Tests
 *
 * TDD: RED phase - these tests should fail initially
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WorkspaceManager } from '../src/workspace.js';
import { Workspace } from '../src/files.js';
import { IDEError, IDEErrorCode } from '../src/types.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

describe('Workspace File Operations', () => {
  let manager: WorkspaceManager;
  let workspace: Workspace;
  let testBaseDir: string;

  beforeEach(async () => {
    testBaseDir = path.join(os.tmpdir(), `cnidarian-ide-files-test-${Date.now()}`);
    fs.mkdirSync(testBaseDir, { recursive: true });

    manager = new WorkspaceManager({ baseDir: testBaseDir });
    const info = await manager.createWorkspace('agent-1', 'test-project');
    workspace = new Workspace(info, manager);
  });

  afterEach(async () => {
    await manager.cleanup();
    if (fs.existsSync(testBaseDir)) {
      fs.rmSync(testBaseDir, { recursive: true, force: true });
    }
  });

  // ==========================================================================
  // writeFile Tests
  // ==========================================================================

  describe('writeFile', () => {
    it('creates a new file', async () => {
      await workspace.writeFile('hello.txt', 'Hello, World!');

      const fullPath = path.join(workspace.rootPath, 'hello.txt');
      expect(fs.existsSync(fullPath)).toBe(true);
    });

    it('writes correct content', async () => {
      await workspace.writeFile('test.txt', 'Test content');

      const fullPath = path.join(workspace.rootPath, 'test.txt');
      const content = fs.readFileSync(fullPath, 'utf-8');
      expect(content).toBe('Test content');
    });

    it('overwrites existing file', async () => {
      await workspace.writeFile('file.txt', 'Original');
      await workspace.writeFile('file.txt', 'Updated');

      const content = await workspace.readFile('file.txt');
      expect(content).toBe('Updated');
    });

    it('creates parent directories', async () => {
      await workspace.writeFile('deep/nested/dir/file.txt', 'Content');

      const fullPath = path.join(workspace.rootPath, 'deep/nested/dir/file.txt');
      expect(fs.existsSync(fullPath)).toBe(true);
    });

    it('rejects path traversal', async () => {
      await expect(workspace.writeFile('../escape.txt', 'Bad'))
        .rejects.toThrow(IDEError);
      await expect(workspace.writeFile('../escape.txt', 'Bad'))
        .rejects.toThrow(expect.objectContaining({ code: IDEErrorCode.PATH_TRAVERSAL }));
    });

    it('rejects absolute paths', async () => {
      await expect(workspace.writeFile('/etc/passwd', 'Bad'))
        .rejects.toThrow(IDEError);
    });

    it('handles empty content', async () => {
      await workspace.writeFile('empty.txt', '');

      const content = await workspace.readFile('empty.txt');
      expect(content).toBe('');
    });

    it('handles unicode content', async () => {
      const unicode = '你好世界 🌍 Привет';
      await workspace.writeFile('unicode.txt', unicode);

      const content = await workspace.readFile('unicode.txt');
      expect(content).toBe(unicode);
    });
  });

  // ==========================================================================
  // readFile Tests
  // ==========================================================================

  describe('readFile', () => {
    it('reads existing file', async () => {
      await workspace.writeFile('test.txt', 'Hello');

      const content = await workspace.readFile('test.txt');
      expect(content).toBe('Hello');
    });

    it('throws on file not found', async () => {
      await expect(workspace.readFile('nonexistent.txt'))
        .rejects.toThrow(IDEError);
      await expect(workspace.readFile('nonexistent.txt'))
        .rejects.toThrow(expect.objectContaining({ code: IDEErrorCode.FILE_NOT_FOUND }));
    });

    it('throws descriptive error for missing file', async () => {
      try {
        await workspace.readFile('missing.txt');
        expect.fail('Should have thrown');
      } catch (error) {
        expect((error as IDEError).message).toContain('missing.txt');
      }
    });

    it('reads file in subdirectory', async () => {
      await workspace.writeFile('sub/dir/file.txt', 'Nested');

      const content = await workspace.readFile('sub/dir/file.txt');
      expect(content).toBe('Nested');
    });

    it('rejects path traversal', async () => {
      await expect(workspace.readFile('../../../etc/passwd'))
        .rejects.toThrow(IDEError);
    });
  });

  // ==========================================================================
  // editFile Tests
  // ==========================================================================

  describe('editFile', () => {
    it('applies simple replacement', async () => {
      await workspace.writeFile('file.txt', 'Hello World');
      await workspace.editFile('file.txt', { old: 'World', new: 'Universe' });

      const content = await workspace.readFile('file.txt');
      expect(content).toBe('Hello Universe');
    });

    it('replaces first occurrence only by default', async () => {
      await workspace.writeFile('file.txt', 'foo foo foo');
      await workspace.editFile('file.txt', { old: 'foo', new: 'bar' });

      const content = await workspace.readFile('file.txt');
      expect(content).toBe('bar foo foo');
    });

    it('replaces all occurrences with replaceAll option', async () => {
      await workspace.writeFile('file.txt', 'foo foo foo');
      await workspace.editFile('file.txt', { old: 'foo', new: 'bar' }, { replaceAll: true });

      const content = await workspace.readFile('file.txt');
      expect(content).toBe('bar bar bar');
    });

    it('throws when old text not found', async () => {
      await workspace.writeFile('file.txt', 'Hello');

      await expect(workspace.editFile('file.txt', { old: 'NotFound', new: 'X' }))
        .rejects.toThrow();
    });

    it('throws on file not found', async () => {
      await expect(workspace.editFile('nonexistent.txt', { old: 'a', new: 'b' }))
        .rejects.toThrow(IDEError);
    });

    it('handles multiline edits', async () => {
      await workspace.writeFile('file.txt', 'line1\nline2\nline3');
      await workspace.editFile('file.txt', { old: 'line2', new: 'modified' });

      const content = await workspace.readFile('file.txt');
      expect(content).toBe('line1\nmodified\nline3');
    });

    it('handles empty replacement', async () => {
      await workspace.writeFile('file.txt', 'Hello World');
      await workspace.editFile('file.txt', { old: ' World', new: '' });

      const content = await workspace.readFile('file.txt');
      expect(content).toBe('Hello');
    });
  });

  // ==========================================================================
  // deleteFile Tests
  // ==========================================================================

  describe('deleteFile', () => {
    it('moves file to trash', async () => {
      await workspace.writeFile('to-delete.txt', 'Content');
      await workspace.deleteFile('to-delete.txt');

      // Original file should not exist
      const originalPath = path.join(workspace.rootPath, 'to-delete.txt');
      expect(fs.existsSync(originalPath)).toBe(false);

      // Should exist in trash
      const trashDir = path.join(workspace.rootPath, '.trash');
      expect(fs.existsSync(trashDir)).toBe(true);
    });

    it('throws on file not found', async () => {
      await expect(workspace.deleteFile('nonexistent.txt'))
        .rejects.toThrow(IDEError);
      await expect(workspace.deleteFile('nonexistent.txt'))
        .rejects.toThrow(expect.objectContaining({ code: IDEErrorCode.FILE_NOT_FOUND }));
    });

    it('rejects path traversal', async () => {
      await expect(workspace.deleteFile('../escape.txt'))
        .rejects.toThrow(IDEError);
    });

    it('handles files in subdirectories', async () => {
      await workspace.writeFile('sub/file.txt', 'Content');
      await workspace.deleteFile('sub/file.txt');

      const originalPath = path.join(workspace.rootPath, 'sub/file.txt');
      expect(fs.existsSync(originalPath)).toBe(false);
    });
  });

  // ==========================================================================
  // listFiles Tests
  // ==========================================================================

  describe('listFiles', () => {
    it('lists files in directory', async () => {
      await workspace.writeFile('file1.txt', 'A');
      await workspace.writeFile('file2.txt', 'B');

      const files = await workspace.listFiles('.');
      const names = files.map((f) => f.name);

      expect(names).toContain('file1.txt');
      expect(names).toContain('file2.txt');
    });

    it('includes directories', async () => {
      await workspace.writeFile('subdir/file.txt', 'A');

      const files = await workspace.listFiles('.');
      const subdir = files.find((f) => f.name === 'subdir');

      expect(subdir).toBeDefined();
      expect(subdir?.isDirectory).toBe(true);
    });

    it('returns file info', async () => {
      await workspace.writeFile('info.txt', 'Content');

      const files = await workspace.listFiles('.');
      const file = files.find((f) => f.name === 'info.txt');

      expect(file).toBeDefined();
      expect(file?.isDirectory).toBe(false);
      expect(file?.size).toBeGreaterThan(0);
      expect(file?.modifiedAt).toBeInstanceOf(Date);
    });

    it('lists subdirectory contents', async () => {
      await workspace.writeFile('sub/a.txt', 'A');
      await workspace.writeFile('sub/b.txt', 'B');

      const files = await workspace.listFiles('sub');
      const names = files.map((f) => f.name);

      expect(names).toContain('a.txt');
      expect(names).toContain('b.txt');
    });

    it('returns empty array for empty directory', async () => {
      // Create an empty subdirectory
      const emptyDir = path.join(workspace.rootPath, 'empty');
      fs.mkdirSync(emptyDir);

      const files = await workspace.listFiles('empty');
      expect(files).toEqual([]);
    });

    it('throws on directory not found', async () => {
      await expect(workspace.listFiles('nonexistent'))
        .rejects.toThrow();
    });

    it('rejects path traversal', async () => {
      await expect(workspace.listFiles('../'))
        .rejects.toThrow(IDEError);
    });

    it('excludes .trash from normal listings', async () => {
      await workspace.writeFile('file.txt', 'A');
      await workspace.deleteFile('file.txt');

      const files = await workspace.listFiles('.');
      const names = files.map((f) => f.name);

      expect(names).not.toContain('.trash');
    });
  });

  // ==========================================================================
  // exists Tests
  // ==========================================================================

  describe('exists', () => {
    it('returns true for existing file', async () => {
      await workspace.writeFile('exists.txt', 'Content');

      expect(await workspace.exists('exists.txt')).toBe(true);
    });

    it('returns false for non-existing file', async () => {
      expect(await workspace.exists('nonexistent.txt')).toBe(false);
    });

    it('returns true for existing directory', async () => {
      await workspace.writeFile('dir/file.txt', 'Content');

      expect(await workspace.exists('dir')).toBe(true);
    });

    it('rejects path traversal', async () => {
      await expect(workspace.exists('../escape'))
        .rejects.toThrow(IDEError);
    });
  });
});
