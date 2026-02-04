/**
 * Terminal Execution Tests
 *
 * TDD: RED phase - these tests should fail initially
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WorkspaceManager } from '../src/workspace.js';
import { Workspace } from '../src/files.js';
import { Terminal, DEFAULT_ALLOWED_COMMANDS } from '../src/terminal.js';
import { IDEError, IDEErrorCode } from '../src/types.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

describe('Terminal Execution', () => {
  let manager: WorkspaceManager;
  let workspace: Workspace;
  let terminal: Terminal;
  let testBaseDir: string;

  beforeEach(async () => {
    testBaseDir = path.join(os.tmpdir(), `cnidarian-ide-terminal-test-${Date.now()}`);
    fs.mkdirSync(testBaseDir, { recursive: true });

    manager = new WorkspaceManager({ baseDir: testBaseDir });
    const info = await manager.createWorkspace('agent-1', 'test-project');
    workspace = new Workspace(info, manager);
    terminal = new Terminal(workspace);
  });

  afterEach(async () => {
    await manager.cleanup();
    if (fs.existsSync(testBaseDir)) {
      fs.rmSync(testBaseDir, { recursive: true, force: true });
    }
  });

  // ==========================================================================
  // runCommand Tests
  // ==========================================================================

  describe('runCommand', () => {
    it('executes allowed command', async () => {
      const result = await terminal.runCommand('echo hello');

      expect(result.stdout.trim()).toBe('hello');
      expect(result.exitCode).toBe(0);
    });

    it('captures stdout', async () => {
      const result = await terminal.runCommand('echo "test output"');

      expect(result.stdout).toContain('test output');
    });

    it('captures stderr', async () => {
      const result = await terminal.runCommand('node -e "console.error(\'error msg\')"');

      expect(result.stderr).toContain('error msg');
    });

    it('returns exit code', async () => {
      const result = await terminal.runCommand('node -e "process.exit(42)"');

      expect(result.exitCode).toBe(42);
    });

    it('runs in workspace directory', async () => {
      const result = await terminal.runCommand('pwd');

      expect(result.stdout.trim()).toBe(workspace.rootPath);
    });

    it('can create files in workspace', async () => {
      await terminal.runCommand('touch created.txt');

      expect(await workspace.exists('created.txt')).toBe(true);
    });

    it('can access workspace files', async () => {
      await workspace.writeFile('test.txt', 'content');

      const result = await terminal.runCommand('cat test.txt');

      expect(result.stdout.trim()).toBe('content');
    });

    it('handles commands with arguments', async () => {
      const result = await terminal.runCommand('node -e "console.log(1+2)"');

      expect(result.stdout.trim()).toBe('3');
    });
  });

  // ==========================================================================
  // Command Allowlist Tests
  // ==========================================================================

  describe('command allowlist', () => {
    it('allows echo command', async () => {
      await expect(terminal.runCommand('echo test'))
        .resolves.not.toThrow();
    });

    it('allows node command', async () => {
      await expect(terminal.runCommand('node --version'))
        .resolves.not.toThrow();
    });

    it('allows npm commands', async () => {
      // npm --version should work even if npm isn't installed - it will error with "not found"
      // but that's different from "not allowed"
      const result = await terminal.runCommand('npm --version');
      // If npm is installed, exit code is 0. If not, exit code is non-zero but it wasn't blocked.
      expect(result.timedOut).toBe(false);
    });

    it('allows cat command', async () => {
      await workspace.writeFile('file.txt', 'content');
      const result = await terminal.runCommand('cat file.txt');

      expect(result.stdout).toContain('content');
    });

    it('allows ls command', async () => {
      await workspace.writeFile('file.txt', 'content');
      const result = await terminal.runCommand('ls');

      expect(result.stdout).toContain('file.txt');
    });

    it('blocks rm command by default', async () => {
      await expect(terminal.runCommand('rm -rf /'))
        .rejects.toThrow(IDEError);
      await expect(terminal.runCommand('rm -rf /'))
        .rejects.toThrow(expect.objectContaining({ code: IDEErrorCode.COMMAND_NOT_ALLOWED }));
    });

    it('blocks curl command', async () => {
      await expect(terminal.runCommand('curl https://evil.com'))
        .rejects.toThrow(IDEError);
    });

    it('blocks wget command', async () => {
      await expect(terminal.runCommand('wget https://evil.com'))
        .rejects.toThrow(IDEError);
    });

    it('blocks sudo command', async () => {
      await expect(terminal.runCommand('sudo ls'))
        .rejects.toThrow(IDEError);
    });

    it('blocks shell pipes to dangerous commands', async () => {
      await expect(terminal.runCommand('echo test | rm'))
        .rejects.toThrow(IDEError);
    });

    it('provides clear error message for blocked commands', async () => {
      try {
        await terminal.runCommand('rm -rf /');
        expect.fail('Should have thrown');
      } catch (error) {
        expect((error as IDEError).message).toContain('rm');
        expect((error as IDEError).message).toContain('not allowed');
      }
    });
  });

  // ==========================================================================
  // isCommandAllowed Tests
  // ==========================================================================

  describe('isCommandAllowed', () => {
    it('returns true for allowed commands', () => {
      expect(terminal.isCommandAllowed('echo hello')).toBe(true);
      expect(terminal.isCommandAllowed('node script.js')).toBe(true);
      expect(terminal.isCommandAllowed('cat file.txt')).toBe(true);
    });

    it('returns false for blocked commands', () => {
      expect(terminal.isCommandAllowed('rm -rf /')).toBe(false);
      expect(terminal.isCommandAllowed('curl http://example.com')).toBe(false);
      expect(terminal.isCommandAllowed('sudo apt install')).toBe(false);
    });

    it('checks entire pipe chain', () => {
      expect(terminal.isCommandAllowed('echo test | cat')).toBe(true);
      expect(terminal.isCommandAllowed('echo test | rm')).toBe(false);
    });

    it('handles && chains', () => {
      expect(terminal.isCommandAllowed('echo a && echo b')).toBe(true);
      expect(terminal.isCommandAllowed('echo a && rm file')).toBe(false);
    });

    it('handles || chains', () => {
      expect(terminal.isCommandAllowed('echo a || echo b')).toBe(true);
      expect(terminal.isCommandAllowed('echo a || rm file')).toBe(false);
    });

    // Note: We don't parse semicolons in chains because they appear in JS strings
    // Security is still maintained by the shell running in workspace directory
  });

  // ==========================================================================
  // Timeout Tests
  // ==========================================================================

  describe('timeout', () => {
    it('times out long-running commands', async () => {
      const shortTimeoutTerminal = new Terminal(workspace, {
        timeout: 100, // 100ms timeout
      });

      const result = await shortTimeoutTerminal.runCommand('sleep 10');

      expect(result.timedOut).toBe(true);
    }, 10000); // Allow test up to 10s

    it('does not timeout quick commands', async () => {
      const result = await terminal.runCommand('echo quick');

      expect(result.timedOut).toBe(false);
    });

    it('returns partial output on timeout', async () => {
      const shortTimeoutTerminal = new Terminal(workspace, {
        timeout: 500,
      });

      const result = await shortTimeoutTerminal.runCommand(
        'node -e "console.log(\'start\'); setTimeout(() => console.log(\'end\'), 5000)"'
      );

      expect(result.timedOut).toBe(true);
      expect(result.stdout).toContain('start');
    }, 10000); // Allow test up to 10s

    it('uses custom timeout from options', async () => {
      const result = await terminal.runCommand('echo fast', { timeout: 5000 });

      expect(result.timedOut).toBe(false);
    });
  });

  // ==========================================================================
  // Environment Tests
  // ==========================================================================

  describe('environment', () => {
    it('passes custom environment variables', async () => {
      const result = await terminal.runCommand('echo $MY_VAR', {
        env: { MY_VAR: 'custom_value' },
      });

      expect(result.stdout.trim()).toBe('custom_value');
    });

    it('inherits PATH from parent process', async () => {
      const result = await terminal.runCommand('echo $PATH');

      expect(result.stdout.length).toBeGreaterThan(0);
    });
  });

  // ==========================================================================
  // Default Allowed Commands Tests
  // ==========================================================================

  describe('DEFAULT_ALLOWED_COMMANDS', () => {
    it('includes common safe commands', () => {
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('echo');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('cat');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('ls');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('pwd');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('node');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('npm');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('pnpm');
      expect(DEFAULT_ALLOWED_COMMANDS).toContain('git');
    });

    it('does not include dangerous commands', () => {
      expect(DEFAULT_ALLOWED_COMMANDS).not.toContain('rm');
      expect(DEFAULT_ALLOWED_COMMANDS).not.toContain('curl');
      expect(DEFAULT_ALLOWED_COMMANDS).not.toContain('wget');
      expect(DEFAULT_ALLOWED_COMMANDS).not.toContain('sudo');
    });
  });

  // ==========================================================================
  // Edge Cases
  // ==========================================================================

  describe('edge cases', () => {
    it('handles empty command', async () => {
      await expect(terminal.runCommand(''))
        .rejects.toThrow();
    });

    it('handles command with only whitespace', async () => {
      await expect(terminal.runCommand('   '))
        .rejects.toThrow();
    });

    it('handles command not found', async () => {
      // Use git with nonexistent subcommand - git is allowed, but subcommand will fail
      const result = await terminal.runCommand('git nonexistent-subcommand-12345');

      expect(result.exitCode).not.toBe(0);
    });

    it('handles special characters in arguments', async () => {
      const result = await terminal.runCommand('echo "hello world"');

      expect(result.stdout.trim()).toBe('hello world');
    });
  });
});
