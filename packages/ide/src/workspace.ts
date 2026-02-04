/**
 * Workspace Manager
 *
 * Manages isolated filesystem workspaces for agents.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { randomUUID } from 'node:crypto';
import { IDEError, IDEErrorCode } from './types.js';
import type { WorkspaceInfo, WorkspaceConfig } from './types.js';

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour
const DEFAULT_BASE_DIR = path.join(os.tmpdir(), 'cnidarian-workspaces');

// ============================================================================
// Workspace Manager
// ============================================================================

/**
 * Manages agent workspaces with isolation and path security
 */
export class WorkspaceManager {
  private workspaces: Map<string, WorkspaceInfo> = new Map();
  private baseDir: string;
  private timeoutMs: number;
  private timeoutHandles: Map<string, NodeJS.Timeout> = new Map();

  constructor(config?: WorkspaceConfig) {
    this.baseDir = config?.baseDir ?? DEFAULT_BASE_DIR;
    this.timeoutMs = config?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    // Ensure base directory exists
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  /**
   * Create a new workspace for an agent
   */
  async createWorkspace(agentId: string, name: string): Promise<WorkspaceInfo> {
    const id = randomUUID();
    const now = new Date();

    // Create unique directory for workspace
    const dirName = `${agentId}-${id.slice(0, 8)}`;
    const rootPath = path.join(this.baseDir, dirName);

    // Create the workspace directory
    fs.mkdirSync(rootPath, { recursive: true });

    const workspace: WorkspaceInfo = {
      id,
      agentId,
      name,
      rootPath,
      createdAt: now,
      lastActivityAt: now,
      isActive: true,
    };

    this.workspaces.set(id, workspace);
    this.resetTimeout(id);

    return workspace;
  }

  /**
   * Get workspace by ID
   */
  getWorkspace(id: string): WorkspaceInfo | undefined {
    const workspace = this.workspaces.get(id);

    if (workspace && workspace.isActive) {
      // Update last activity
      workspace.lastActivityAt = new Date();
      this.resetTimeout(id);
    }

    return workspace;
  }

  /**
   * Destroy a workspace
   */
  async destroyWorkspace(id: string): Promise<void> {
    const workspace = this.workspaces.get(id);

    if (!workspace) {
      return; // Already destroyed or never existed
    }

    // Mark as inactive
    workspace.isActive = false;

    // Clear timeout
    const timeout = this.timeoutHandles.get(id);
    if (timeout) {
      clearTimeout(timeout);
      this.timeoutHandles.delete(id);
    }

    // Remove directory
    if (fs.existsSync(workspace.rootPath)) {
      fs.rmSync(workspace.rootPath, { recursive: true, force: true });
    }

    // Remove from tracking
    this.workspaces.delete(id);
  }

  /**
   * List all workspaces for an agent
   */
  listWorkspaces(agentId: string): WorkspaceInfo[] {
    return Array.from(this.workspaces.values()).filter(
      (ws) => ws.agentId === agentId && ws.isActive
    );
  }

  /**
   * Check if a path is safe (within workspace)
   */
  isPathSafe(workspaceId: string, relativePath: string): boolean {
    const workspace = this.workspaces.get(workspaceId);

    if (!workspace) {
      return false;
    }

    // Reject absolute paths
    if (path.isAbsolute(relativePath)) {
      return false;
    }

    // Resolve the full path
    const fullPath = path.resolve(workspace.rootPath, relativePath);

    // Normalize both paths for comparison
    const normalizedRoot = path.normalize(workspace.rootPath);
    const normalizedFull = path.normalize(fullPath);

    // Check if the resolved path is within the workspace
    return normalizedFull.startsWith(normalizedRoot + path.sep) ||
           normalizedFull === normalizedRoot;
  }

  /**
   * Resolve a relative path to absolute path within workspace
   */
  resolvePath(workspaceId: string, relativePath: string): string {
    const workspace = this.workspaces.get(workspaceId);

    if (!workspace) {
      throw new IDEError(
        IDEErrorCode.WORKSPACE_NOT_FOUND,
        `Workspace not found: ${workspaceId}`
      );
    }

    if (!this.isPathSafe(workspaceId, relativePath)) {
      throw new IDEError(
        IDEErrorCode.PATH_TRAVERSAL,
        `Path traversal attempt detected: ${relativePath}`
      );
    }

    return path.resolve(workspace.rootPath, relativePath);
  }

  /**
   * Clean up all workspaces
   */
  async cleanup(): Promise<void> {
    const ids = Array.from(this.workspaces.keys());

    for (const id of ids) {
      await this.destroyWorkspace(id);
    }

    // Clear all timeout handles
    for (const timeout of this.timeoutHandles.values()) {
      clearTimeout(timeout);
    }
    this.timeoutHandles.clear();
  }

  /**
   * Reset timeout for a workspace
   */
  private resetTimeout(id: string): void {
    // Clear existing timeout
    const existing = this.timeoutHandles.get(id);
    if (existing) {
      clearTimeout(existing);
    }

    // Set new timeout
    const timeout = setTimeout(async () => {
      await this.destroyWorkspace(id);
    }, this.timeoutMs);

    this.timeoutHandles.set(id, timeout);
  }
}
