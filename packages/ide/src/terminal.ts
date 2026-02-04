/**
 * Terminal Execution
 *
 * Controlled command execution within a workspace.
 */

import { spawn } from 'node:child_process';
import { IDEError, IDEErrorCode } from './types.js';
import type { CommandResult, CommandOptions } from './types.js';
import type { Workspace } from './files.js';

/**
 * Default allowed commands
 */
export const DEFAULT_ALLOWED_COMMANDS = [
  'echo',
  'cat',
  'ls',
  'pwd',
  'node',
  'npm',
  'pnpm',
  'npx',
  'yarn',
  'git',
  'touch',
  'mkdir',
  'cp',
  'mv',
  'head',
  'tail',
  'grep',
  'find',
  'which',
  'env',
  'printenv',
  'date',
  'whoami',
  'basename',
  'dirname',
  'realpath',
  'wc',
  'sort',
  'uniq',
  'diff',
  'test',
  '[',
  'true',
  'false',
  'sleep', // For testing timeouts
];

/**
 * Blocked commands (always rejected regardless of allowlist)
 */
const BLOCKED_COMMANDS = [
  'rm',
  'rmdir',
  'curl',
  'wget',
  'sudo',
  'su',
  'chmod',
  'chown',
  'dd',
  'mkfs',
  'fdisk',
  'mount',
  'umount',
  'kill',
  'killall',
  'pkill',
  'shutdown',
  'reboot',
  'poweroff',
  'halt',
  'nc',
  'netcat',
  'ncat',
  'telnet',
  'ssh',
  'scp',
  'rsync',
  'ftp',
  'sftp',
];

/**
 * Terminal configuration
 */
export interface TerminalConfig {
  /** Command timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Allowed commands (default: DEFAULT_ALLOWED_COMMANDS) */
  allowedCommands?: string[];
}

const DEFAULT_TIMEOUT = 30000; // 30 seconds

/**
 * Terminal for executing commands in a workspace
 */
export class Terminal {
  private workspace: Workspace;
  private timeout: number;
  private allowedCommands: Set<string>;

  constructor(workspace: Workspace, config?: TerminalConfig) {
    this.workspace = workspace;
    this.timeout = config?.timeout ?? DEFAULT_TIMEOUT;
    this.allowedCommands = new Set(config?.allowedCommands ?? DEFAULT_ALLOWED_COMMANDS);
  }

  /**
   * Execute a command in the workspace
   */
  async runCommand(command: string, options?: CommandOptions): Promise<CommandResult> {
    // Validate command is not empty
    const trimmed = command.trim();
    if (!trimmed) {
      throw new IDEError(
        IDEErrorCode.COMMAND_NOT_ALLOWED,
        'Command cannot be empty'
      );
    }

    // Check if command is allowed
    if (!this.isCommandAllowed(trimmed)) {
      const baseCmd = this.extractBaseCommand(trimmed);
      throw new IDEError(
        IDEErrorCode.COMMAND_NOT_ALLOWED,
        `Command not allowed: ${baseCmd}`
      );
    }

    const timeout = options?.timeout ?? this.timeout;
    const env = {
      ...process.env,
      ...options?.env,
    };

    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      // Use shell to execute the command with detached process group
      const child = spawn('sh', ['-c', trimmed], {
        cwd: this.workspace.rootPath,
        env,
        detached: true,
      });

      // Capture stdout
      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      // Capture stderr
      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      // Set timeout
      const timeoutId = setTimeout(() => {
        timedOut = true;
        // Kill the entire process group
        if (child.pid) {
          try {
            process.kill(-child.pid, 'SIGKILL');
          } catch {
            // Process may have already exited
            child.kill('SIGKILL');
          }
        }
      }, timeout);

      // Handle process exit
      child.on('close', (code) => {
        clearTimeout(timeoutId);
        resolve({
          stdout,
          stderr,
          exitCode: code ?? (timedOut ? 137 : 1),
          timedOut,
        });
      });

      // Handle errors
      child.on('error', (err) => {
        clearTimeout(timeoutId);
        resolve({
          stdout,
          stderr: stderr + err.message,
          exitCode: 1,
          timedOut: false,
        });
      });
    });
  }

  /**
   * Check if a command is allowed
   */
  isCommandAllowed(command: string): boolean {
    // Parse all commands in the pipeline/chain
    const commands = this.parseCommandChain(command);

    // All commands must be allowed
    for (const cmd of commands) {
      const baseCmd = this.extractBaseCommand(cmd);

      // Check if blocked
      if (BLOCKED_COMMANDS.includes(baseCmd)) {
        return false;
      }

      // Check if allowed
      if (!this.allowedCommands.has(baseCmd)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Extract the base command from a command string
   */
  private extractBaseCommand(command: string): string {
    const trimmed = command.trim();

    // Handle leading environment variables (VAR=value cmd)
    const envMatch = trimmed.match(/^(?:[A-Z_][A-Z0-9_]*=[^\s]*\s+)*(.+)/i);
    const withoutEnv = envMatch ? envMatch[1] : trimmed;

    // Get the first word (the command name)
    const parts = withoutEnv.split(/\s+/);
    return parts[0] || '';
  }

  /**
   * Parse a command chain (pipes, &&, ||)
   * Note: We don't split on `;` because it's commonly used in JS strings
   */
  private parseCommandChain(command: string): string[] {
    // Split on pipe, &&, || but NOT on ; (too easily appears in quoted strings)
    // This is a simplified parser - a full parser would handle nested quotes
    const separators = /\s*(?:\|(?!\|)|\|{2}|&&)\s*/;
    const parts = command.split(separators);

    return parts
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  }
}
