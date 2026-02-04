/**
 * @cnidarian/ide
 *
 * Virtual IDE for agent code editing with sandboxed workspaces.
 */

// Workspace Manager
export { WorkspaceManager } from './workspace.js';

// Workspace with file operations
export { Workspace } from './files.js';
export type { EditOptions } from './files.js';

// Terminal execution
export { Terminal, DEFAULT_ALLOWED_COMMANDS } from './terminal.js';
export type { TerminalConfig } from './terminal.js';

// Types
export type {
  WorkspaceInfo,
  WorkspaceConfig,
  FileInfo,
  EditOperation,
  CommandResult,
  CommandOptions,
} from './types.js';

export { IDEError, IDEErrorCode } from './types.js';
