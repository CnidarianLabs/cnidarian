/**
 * Workspace File Operations
 *
 * File read/write/edit operations within a workspace.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { IDEError, IDEErrorCode } from './types.js';
import type { WorkspaceInfo, FileInfo, EditOperation } from './types.js';
import type { WorkspaceManager } from './workspace.js';

/**
 * Edit options
 */
export interface EditOptions {
  /** Replace all occurrences instead of just first */
  replaceAll?: boolean;
}

/**
 * Workspace with file operations
 */
export class Workspace {
  public readonly id: string;
  public readonly agentId: string;
  public readonly name: string;
  public readonly rootPath: string;
  private manager: WorkspaceManager;

  constructor(info: WorkspaceInfo, manager: WorkspaceManager) {
    this.id = info.id;
    this.agentId = info.agentId;
    this.name = info.name;
    this.rootPath = info.rootPath;
    this.manager = manager;
  }

  /**
   * Write content to a file
   */
  async writeFile(filePath: string, content: string): Promise<void> {
    const fullPath = this.resolvePath(filePath);

    // Create parent directories
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(fullPath, content, 'utf-8');
  }

  /**
   * Read file contents
   */
  async readFile(filePath: string): Promise<string> {
    const fullPath = this.resolvePath(filePath);

    if (!fs.existsSync(fullPath)) {
      throw new IDEError(
        IDEErrorCode.FILE_NOT_FOUND,
        `File not found: ${filePath}`
      );
    }

    return fs.readFileSync(fullPath, 'utf-8');
  }

  /**
   * Edit a file by replacing text
   */
  async editFile(filePath: string, edit: EditOperation, options?: EditOptions): Promise<void> {
    const content = await this.readFile(filePath);

    if (!content.includes(edit.old)) {
      throw new IDEError(
        IDEErrorCode.FILE_NOT_FOUND,
        `Text not found in file: "${edit.old}"`
      );
    }

    let newContent: string;
    if (options?.replaceAll) {
      newContent = content.split(edit.old).join(edit.new);
    } else {
      newContent = content.replace(edit.old, edit.new);
    }

    await this.writeFile(filePath, newContent);
  }

  /**
   * Delete a file (move to trash)
   */
  async deleteFile(filePath: string): Promise<void> {
    const fullPath = this.resolvePath(filePath);

    if (!fs.existsSync(fullPath)) {
      throw new IDEError(
        IDEErrorCode.FILE_NOT_FOUND,
        `File not found: ${filePath}`
      );
    }

    // Create trash directory
    const trashDir = path.join(this.rootPath, '.trash');
    if (!fs.existsSync(trashDir)) {
      fs.mkdirSync(trashDir, { recursive: true });
    }

    // Generate unique trash filename
    const timestamp = Date.now();
    const basename = path.basename(filePath);
    const trashPath = path.join(trashDir, `${timestamp}-${basename}`);

    // Move to trash
    fs.renameSync(fullPath, trashPath);
  }

  /**
   * List files in a directory
   */
  async listFiles(directory: string): Promise<FileInfo[]> {
    const fullPath = this.resolvePath(directory);

    if (!fs.existsSync(fullPath)) {
      throw new IDEError(
        IDEErrorCode.FILE_NOT_FOUND,
        `Directory not found: ${directory}`
      );
    }

    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    const files: FileInfo[] = [];

    for (const entry of entries) {
      // Skip .trash directory
      if (entry.name === '.trash') {
        continue;
      }

      const entryPath = path.join(fullPath, entry.name);
      const stats = fs.statSync(entryPath);

      files.push({
        name: entry.name,
        path: path.join(directory, entry.name),
        isDirectory: entry.isDirectory(),
        size: stats.size,
        modifiedAt: stats.mtime,
      });
    }

    return files;
  }

  /**
   * Check if a path exists
   */
  async exists(filePath: string): Promise<boolean> {
    const fullPath = this.resolvePath(filePath);
    return fs.existsSync(fullPath);
  }

  /**
   * Resolve a relative path to absolute, with security check
   */
  private resolvePath(relativePath: string): string {
    if (!this.manager.isPathSafe(this.id, relativePath)) {
      throw new IDEError(
        IDEErrorCode.PATH_TRAVERSAL,
        `Path traversal attempt detected: ${relativePath}`
      );
    }

    return this.manager.resolvePath(this.id, relativePath);
  }
}
