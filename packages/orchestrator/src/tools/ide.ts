/**
 * IDE Tools
 *
 * Tools for workspace management, file operations, and terminal execution.
 * These tools allow agents to work with code in isolated workspaces.
 */

import { z } from 'zod';
import type { ToolDefinition } from './registry';

// ============================================================================
// Types
// ============================================================================

/**
 * Workspace interface matching @cnidarian/ide
 */
export interface Workspace {
  id: string;
  agentId: string;
  name: string;
  rootPath: string;
  readFile(path: string): Promise<string>;
  writeFile(path: string, content: string): Promise<void>;
  editFile(
    path: string,
    edit: { old: string; new: string },
    options?: { replaceAll?: boolean }
  ): Promise<void>;
  deleteFile(path: string): Promise<void>;
  listFiles(directory?: string): Promise<FileInfo[]>;
  exists(path: string): Promise<boolean>;
  runCommand(command: string, options?: CommandOptions): Promise<CommandResult>;
}

export interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: Date;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

export interface CommandOptions {
  timeout?: number;
  env?: Record<string, string>;
}

/**
 * Workspace manager interface
 */
export interface WorkspaceManager {
  createWorkspace(agentId: string, name?: string): Promise<Workspace>;
  getWorkspace(workspaceId: string): Workspace | undefined;
  listWorkspaces(agentId: string): Array<{ id: string; name: string; agentId: string }>;
  destroyWorkspace(workspaceId: string): Promise<void>;
}

/**
 * Context provided to IDE tools during execution
 */
export interface IDEToolContext {
  agentId: string;
  workspaceManager: WorkspaceManager;
  /** Current workspace ID, if one is active */
  workspaceId?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get or create a workspace for the agent
 */
async function getOrCreateWorkspace(context: IDEToolContext): Promise<Workspace> {
  // If we have an active workspace ID, try to get it
  if (context.workspaceId) {
    const existing = context.workspaceManager.getWorkspace(context.workspaceId);
    if (existing) {
      return existing;
    }
  }

  // Check if agent has any workspaces
  const workspaces = context.workspaceManager.listWorkspaces(context.agentId);
  if (workspaces.length > 0) {
    const workspace = context.workspaceManager.getWorkspace(workspaces[0].id);
    if (workspace) {
      return workspace;
    }
  }

  // Create new workspace
  return context.workspaceManager.createWorkspace(context.agentId);
}

// ============================================================================
// Tool Schemas
// ============================================================================

const readFileSchema = z.object({
  path: z.string().describe('Relative path to the file within the workspace'),
});

const writeFileSchema = z.object({
  path: z.string().describe('Relative path to the file within the workspace'),
  content: z.string().describe('Content to write to the file'),
});

const editFileSchema = z.object({
  path: z.string().describe('Relative path to the file within the workspace'),
  oldText: z.string().describe('Text to find and replace'),
  newText: z.string().describe('Replacement text'),
  replaceAll: z
    .boolean()
    .optional()
    .describe('Replace all occurrences (default: false)'),
});

const deleteFileSchema = z.object({
  path: z.string().describe('Relative path to the file to delete'),
});

const listFilesSchema = z.object({
  directory: z
    .string()
    .optional()
    .describe('Relative path to directory (default: workspace root)'),
  recursive: z
    .boolean()
    .optional()
    .describe('List files recursively'),
});

const existsSchema = z.object({
  path: z.string().describe('Relative path to check'),
});

const runCommandSchema = z.object({
  command: z.string().describe('Command to execute'),
  timeout: z
    .number()
    .optional()
    .describe('Timeout in milliseconds (default: 30000)'),
  env: z
    .record(z.string())
    .optional()
    .describe('Additional environment variables'),
});

const searchFilesSchema = z.object({
  query: z.string().describe('Search query'),
  type: z
    .enum(['filename', 'content'])
    .describe('Search by filename or file content'),
  directory: z
    .string()
    .optional()
    .describe('Directory to search in (default: workspace root)'),
  maxResults: z
    .number()
    .optional()
    .describe('Maximum number of results (default: 50)'),
});

const createDirectorySchema = z.object({
  path: z.string().describe('Relative path to the directory to create'),
});

// ============================================================================
// Tool Definitions
// ============================================================================

/**
 * Read file contents
 */
export function createIDEReadFileTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof readFileSchema> {
  return {
    name: 'ide_read_file',
    description: 'Read the contents of a file in the workspace.',
    parameters: readFileSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        const content = await workspace.readFile(args.path);
        return {
          success: true,
          path: args.path,
          content,
          length: content.length,
        };
      } catch (error) {
        return {
          success: false,
          path: args.path,
          error: error instanceof Error ? error.message : 'Failed to read file',
        };
      }
    },
  };
}

/**
 * Write file contents
 */
export function createIDEWriteFileTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof writeFileSchema> {
  return {
    name: 'ide_write_file',
    description:
      'Write content to a file in the workspace. Creates the file if it does not exist.',
    parameters: writeFileSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        await workspace.writeFile(args.path, args.content);
        return {
          success: true,
          path: args.path,
          bytesWritten: args.content.length,
        };
      } catch (error) {
        return {
          success: false,
          path: args.path,
          error: error instanceof Error ? error.message : 'Failed to write file',
        };
      }
    },
  };
}

/**
 * Edit file with text replacement
 */
export function createIDEEditFileTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof editFileSchema> {
  return {
    name: 'ide_edit_file',
    description:
      'Edit a file by replacing text. Finds oldText and replaces it with newText.',
    parameters: editFileSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        await workspace.editFile(
          args.path,
          { old: args.oldText, new: args.newText },
          { replaceAll: args.replaceAll }
        );
        return {
          success: true,
          path: args.path,
          replaced: args.oldText,
          with: args.newText,
        };
      } catch (error) {
        return {
          success: false,
          path: args.path,
          error: error instanceof Error ? error.message : 'Failed to edit file',
        };
      }
    },
  };
}

/**
 * Delete a file
 */
export function createIDEDeleteFileTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof deleteFileSchema> {
  return {
    name: 'ide_delete_file',
    description: 'Delete a file from the workspace (moves to trash).',
    parameters: deleteFileSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        await workspace.deleteFile(args.path);
        return {
          success: true,
          path: args.path,
          message: 'File moved to trash',
        };
      } catch (error) {
        return {
          success: false,
          path: args.path,
          error: error instanceof Error ? error.message : 'Failed to delete file',
        };
      }
    },
  };
}

/**
 * List files in directory
 */
export function createIDEListFilesTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof listFilesSchema> {
  return {
    name: 'ide_list_files',
    description: 'List files and directories in the workspace.',
    parameters: listFilesSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        const files = await workspace.listFiles(args.directory || '.');

        // If recursive, we'd need to implement recursion
        // For now, just return the directory listing
        const fileList = files.map((f) => ({
          name: f.name,
          path: f.path,
          isDirectory: f.isDirectory,
          size: f.size,
        }));

        return {
          success: true,
          directory: args.directory || '.',
          files: fileList,
          count: fileList.length,
        };
      } catch (error) {
        return {
          success: false,
          directory: args.directory || '.',
          error: error instanceof Error ? error.message : 'Failed to list files',
        };
      }
    },
  };
}

/**
 * Check if file exists
 */
export function createIDEExistsTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof existsSchema> {
  return {
    name: 'ide_exists',
    description: 'Check if a file or directory exists in the workspace.',
    parameters: existsSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        const exists = await workspace.exists(args.path);
        return {
          exists,
          path: args.path,
        };
      } catch (error) {
        return {
          exists: false,
          path: args.path,
          error: error instanceof Error ? error.message : 'Failed to check existence',
        };
      }
    },
  };
}

/**
 * Run terminal command
 */
export function createIDERunCommandTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof runCommandSchema> {
  return {
    name: 'ide_run_command',
    description:
      'Run a terminal command in the workspace. Only allowed commands can be executed.',
    parameters: runCommandSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        const result = await workspace.runCommand(args.command, {
          timeout: args.timeout,
          env: args.env,
        });

        return {
          success: result.exitCode === 0,
          command: args.command,
          exitCode: result.exitCode,
          stdout: result.stdout,
          stderr: result.stderr,
          timedOut: result.timedOut,
        };
      } catch (error) {
        return {
          success: false,
          command: args.command,
          error: error instanceof Error ? error.message : 'Failed to run command',
        };
      }
    },
  };
}

/**
 * Search files by name or content
 */
export function createIDESearchFilesTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof searchFilesSchema> {
  return {
    name: 'ide_search_files',
    description:
      'Search for files by name or content in the workspace.',
    parameters: searchFilesSchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        const maxResults = args.maxResults || 50;

        if (args.type === 'filename') {
          // Search by filename using find
          const result = await workspace.runCommand(
            `find ${args.directory || '.'} -name "*${args.query}*" -type f 2>/dev/null | head -${maxResults}`
          );

          const files = result.stdout
            .split('\n')
            .filter((f) => f.trim())
            .map((f) => f.replace(/^\.\//, ''));

          return {
            success: true,
            query: args.query,
            type: 'filename',
            files,
            count: files.length,
          };
        } else {
          // Search by content using grep
          const result = await workspace.runCommand(
            `grep -r -l "${args.query}" ${args.directory || '.'} 2>/dev/null | head -${maxResults}`
          );

          const files = result.stdout
            .split('\n')
            .filter((f) => f.trim())
            .map((f) => f.replace(/^\.\//, ''));

          return {
            success: true,
            query: args.query,
            type: 'content',
            files,
            count: files.length,
          };
        }
      } catch (error) {
        return {
          success: false,
          query: args.query,
          error: error instanceof Error ? error.message : 'Search failed',
        };
      }
    },
  };
}

/**
 * Create a directory
 */
export function createIDECreateDirectoryTool(
  getContext: () => IDEToolContext
): ToolDefinition<typeof createDirectorySchema> {
  return {
    name: 'ide_create_directory',
    description: 'Create a new directory in the workspace.',
    parameters: createDirectorySchema,
    execute: async (args) => {
      const context = getContext();
      const workspace = await getOrCreateWorkspace(context);

      try {
        const result = await workspace.runCommand(`mkdir -p "${args.path}"`);

        if (result.exitCode === 0) {
          return {
            success: true,
            path: args.path,
          };
        } else {
          return {
            success: false,
            path: args.path,
            error: result.stderr || 'Failed to create directory',
          };
        }
      } catch (error) {
        return {
          success: false,
          path: args.path,
          error: error instanceof Error ? error.message : 'Failed to create directory',
        };
      }
    },
  };
}

// ============================================================================
// Tool Registration Helper
// ============================================================================

/**
 * Register all IDE tools with a tool registry
 */
export function registerIDETools(
  registry: { register: (tool: ToolDefinition) => void },
  getContext: () => IDEToolContext
): void {
  const tools = [
    createIDEReadFileTool(getContext),
    createIDEWriteFileTool(getContext),
    createIDEEditFileTool(getContext),
    createIDEDeleteFileTool(getContext),
    createIDEListFilesTool(getContext),
    createIDEExistsTool(getContext),
    createIDERunCommandTool(getContext),
    createIDESearchFilesTool(getContext),
    createIDECreateDirectoryTool(getContext),
  ];

  for (const tool of tools) {
    registry.register(tool);
  }
}

/**
 * Get all IDE tool definitions
 */
export function getIDETools(getContext: () => IDEToolContext): ToolDefinition[] {
  return [
    createIDEReadFileTool(getContext),
    createIDEWriteFileTool(getContext),
    createIDEEditFileTool(getContext),
    createIDEDeleteFileTool(getContext),
    createIDEListFilesTool(getContext),
    createIDEExistsTool(getContext),
    createIDERunCommandTool(getContext),
    createIDESearchFilesTool(getContext),
    createIDECreateDirectoryTool(getContext),
  ];
}
