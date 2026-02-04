/**
 * IDE Package Types
 *
 * Type definitions for the virtual IDE workspace management.
 */

// ============================================================================
// Workspace Types
// ============================================================================

/**
 * Workspace information
 */
export interface WorkspaceInfo {
  /** Unique workspace identifier */
  id: string;
  /** Agent that owns this workspace */
  agentId: string;
  /** Workspace name */
  name: string;
  /** Root directory path */
  rootPath: string;
  /** When the workspace was created */
  createdAt: Date;
  /** Last activity timestamp */
  lastActivityAt: Date;
  /** Whether workspace is active */
  isActive: boolean;
}

/**
 * Workspace configuration options
 */
export interface WorkspaceConfig {
  /** Base directory for all workspaces */
  baseDir?: string;
  /** Workspace timeout in milliseconds (default: 1 hour) */
  timeoutMs?: number;
  /** Maximum disk quota in bytes (default: 100MB) */
  maxDiskBytes?: number;
}

// ============================================================================
// File Types
// ============================================================================

/**
 * File information
 */
export interface FileInfo {
  /** File name */
  name: string;
  /** Full path relative to workspace root */
  path: string;
  /** Whether this is a directory */
  isDirectory: boolean;
  /** File size in bytes */
  size: number;
  /** Last modified timestamp */
  modifiedAt: Date;
}

/**
 * Edit operation for a file
 */
export interface EditOperation {
  /** Old text to find */
  old: string;
  /** New text to replace with */
  new: string;
}

// ============================================================================
// Terminal Types
// ============================================================================

/**
 * Command execution result
 */
export interface CommandResult {
  /** Standard output */
  stdout: string;
  /** Standard error */
  stderr: string;
  /** Exit code */
  exitCode: number;
  /** Whether command timed out */
  timedOut: boolean;
}

/**
 * Command execution options
 */
export interface CommandOptions {
  /** Timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Environment variables */
  env?: Record<string, string>;
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * IDE-specific error codes
 */
export enum IDEErrorCode {
  WORKSPACE_NOT_FOUND = 'WORKSPACE_NOT_FOUND',
  WORKSPACE_EXISTS = 'WORKSPACE_EXISTS',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  PATH_TRAVERSAL = 'PATH_TRAVERSAL',
  COMMAND_NOT_ALLOWED = 'COMMAND_NOT_ALLOWED',
  COMMAND_TIMEOUT = 'COMMAND_TIMEOUT',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
}

/**
 * IDE error with code
 */
export class IDEError extends Error {
  constructor(
    public readonly code: IDEErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'IDEError';
  }
}
