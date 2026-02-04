/**
 * Workspace API Routes
 *
 * Endpoints for managing IDE workspaces with code-server integration.
 * Provides workspace lifecycle, file operations, and code-server URL generation.
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';

// ============================================================================
// Types
// ============================================================================

interface Workspace {
  id: string;
  agentId: string;
  name: string;
  path: string;
  codeServerUrl: string | null;
  status: 'creating' | 'active' | 'stopped' | 'error';
  createdAt: string;
  lastAccessedAt: string;
  metadata: Record<string, unknown>;
}

interface WorkspaceFile {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: string;
}

// ============================================================================
// Configuration
// ============================================================================

const IDE_SERVICE_URL = process.env.IDE_SERVICE_URL || 'http://localhost:8080';
const IDE_PUBLIC_URL = process.env.IDE_PUBLIC_URL || 'http://localhost:8080';
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Get token secret from environment - REQUIRED in production
function getTokenSecret(): string {
  const secret = process.env.TOKEN_SECRET || process.env.TEST_TOKEN_SECRET;
  if (!secret) {
    throw new Error(
      'TOKEN_SECRET environment variable is required. ' +
      'Run "cnidarian init" to generate secure secrets.'
    );
  }
  if (secret.length < 32) {
    throw new Error(
      'TOKEN_SECRET must be at least 32 characters. ' +
      'Run "cnidarian init" to generate a secure key.'
    );
  }
  return secret;
}

const TOKEN_SECRET = getTokenSecret();

// ============================================================================
// Mock Workspace Manager
// ============================================================================

class WorkspaceManager {
  private workspaces: Map<string, Workspace> = new Map();
  private nextId = 1;

  async createWorkspace(
    agentId: string,
    name?: string
  ): Promise<Workspace> {
    const id = `ws-${this.nextId++}`;
    const workspaceName = name || `workspace-${id}`;
    const workspacePath = `/workspace/${agentId}/${workspaceName}`;

    const workspace: Workspace = {
      id,
      agentId,
      name: workspaceName,
      path: workspacePath,
      codeServerUrl: null,
      status: 'creating',
      createdAt: new Date().toISOString(),
      lastAccessedAt: new Date().toISOString(),
      metadata: {},
    };

    this.workspaces.set(id, workspace);

    // Simulate workspace creation
    setTimeout(() => {
      const ws = this.workspaces.get(id);
      if (ws) {
        ws.status = 'active';
      }
    }, 100);

    return workspace;
  }

  getWorkspace(id: string): Workspace | undefined {
    return this.workspaces.get(id);
  }

  listWorkspaces(agentId?: string): Workspace[] {
    const all = Array.from(this.workspaces.values());
    if (agentId) {
      return all.filter((ws) => ws.agentId === agentId);
    }
    return all;
  }

  async deleteWorkspace(id: string): Promise<void> {
    this.workspaces.delete(id);
  }

  updateLastAccess(id: string): void {
    const workspace = this.workspaces.get(id);
    if (workspace) {
      workspace.lastAccessedAt = new Date().toISOString();
    }
  }

  async getFiles(id: string, directory?: string): Promise<WorkspaceFile[]> {
    const workspace = this.workspaces.get(id);
    if (!workspace) {
      throw new Error('Workspace not found');
    }

    // Mock file listing
    return [
      {
        name: 'package.json',
        path: 'package.json',
        isDirectory: false,
        size: 1024,
        modifiedAt: new Date().toISOString(),
      },
      {
        name: 'src',
        path: 'src',
        isDirectory: true,
        size: 0,
        modifiedAt: new Date().toISOString(),
      },
      {
        name: 'README.md',
        path: 'README.md',
        isDirectory: false,
        size: 512,
        modifiedAt: new Date().toISOString(),
      },
    ];
  }
}

// Singleton manager
const workspaceManager = new WorkspaceManager();

// ============================================================================
// Token Generation
// ============================================================================

/**
 * Generate a secure token for code-server access
 */
function generateWorkspaceToken(
  workspaceId: string,
  agentId: string,
  userId?: string
): string {
  const payload = {
    workspaceId,
    agentId,
    userId: userId || 'anonymous',
    exp: Date.now() + TOKEN_EXPIRY,
    iat: Date.now(),
  };

  const data = JSON.stringify(payload);
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(data)
    .digest('hex');

  const token = Buffer.from(`${data}.${signature}`).toString('base64url');
  return token;
}

/**
 * Verify a workspace token
 */
function verifyWorkspaceToken(token: string): {
  valid: boolean;
  payload?: {
    workspaceId: string;
    agentId: string;
    userId: string;
    exp: number;
    iat: number;
  };
  error?: string;
} {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const [data, signature] = decoded.split('.');

    if (!data || !signature) {
      return { valid: false, error: 'Invalid token format' };
    }

    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', TOKEN_SECRET)
      .update(data)
      .digest('hex');

    if (signature !== expectedSignature) {
      return { valid: false, error: 'Invalid signature' };
    }

    const payload = JSON.parse(data);

    // Check expiration
    if (payload.exp < Date.now()) {
      return { valid: false, error: 'Token expired' };
    }

    return { valid: true, payload };
  } catch (error) {
    return { valid: false, error: 'Token verification failed' };
  }
}

/**
 * Build the code-server URL for a workspace
 */
function buildCodeServerUrl(
  workspaceId: string,
  workspacePath: string,
  token: string
): string {
  const params = new URLSearchParams({
    folder: workspacePath,
    token,
  });

  return `${IDE_PUBLIC_URL}/?${params.toString()}`;
}

// ============================================================================
// Validation Schemas
// ============================================================================

const createWorkspaceSchema = z.object({
  name: z.string().optional(),
  template: z.string().optional(),
  gitUrl: z.string().url().optional(),
});

const listFilesSchema = z.object({
  directory: z.string().optional(),
});

// ============================================================================
// Route Handlers
// ============================================================================

export function createWorkspaceRoutes(): Router {
  const router = Router();

  // Create workspace for agent
  router.post('/agents/:agentId/workspaces', async (req: Request, res: Response) => {
    try {
      const { agentId } = req.params;
      const body = createWorkspaceSchema.parse(req.body || {});

      const workspace = await workspaceManager.createWorkspace(agentId, body.name);

      res.status(201).json({
        id: workspace.id,
        agentId: workspace.agentId,
        name: workspace.name,
        path: workspace.path,
        status: workspace.status,
        createdAt: workspace.createdAt,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({
        error: 'Failed to create workspace',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // List workspaces for agent
  router.get('/agents/:agentId/workspaces', (req: Request, res: Response) => {
    const { agentId } = req.params;
    const workspaces = workspaceManager.listWorkspaces(agentId);

    res.json({
      workspaces: workspaces.map((ws) => ({
        id: ws.id,
        name: ws.name,
        path: ws.path,
        status: ws.status,
        createdAt: ws.createdAt,
        lastAccessedAt: ws.lastAccessedAt,
      })),
      count: workspaces.length,
    });
  });

  // Get workspace by ID
  router.get('/workspaces/:workspaceId', (req: Request, res: Response) => {
    const { workspaceId } = req.params;
    const workspace = workspaceManager.getWorkspace(workspaceId);

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    res.json({
      id: workspace.id,
      agentId: workspace.agentId,
      name: workspace.name,
      path: workspace.path,
      status: workspace.status,
      createdAt: workspace.createdAt,
      lastAccessedAt: workspace.lastAccessedAt,
      metadata: workspace.metadata,
    });
  });

  // Get code-server URL for workspace
  router.get('/workspaces/:workspaceId/url', (req: Request, res: Response) => {
    const { workspaceId } = req.params;
    const workspace = workspaceManager.getWorkspace(workspaceId);

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (workspace.status !== 'active') {
      return res.status(400).json({
        error: 'Workspace not ready',
        status: workspace.status,
      });
    }

    // Generate access token
    const userId = (req as any).userId || 'anonymous';
    const token = generateWorkspaceToken(workspace.id, workspace.agentId, userId);

    // Build code-server URL
    const url = buildCodeServerUrl(workspace.id, workspace.path, token);

    // Update last access time
    workspaceManager.updateLastAccess(workspaceId);

    res.json({
      url,
      expiresIn: TOKEN_EXPIRY / 1000, // seconds
      workspace: {
        id: workspace.id,
        name: workspace.name,
        path: workspace.path,
      },
    });
  });

  // Verify workspace token
  router.post('/workspaces/verify-token', (req: Request, res: Response) => {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token required' });
    }

    const result = verifyWorkspaceToken(token);

    if (!result.valid) {
      return res.status(401).json({
        valid: false,
        error: result.error,
      });
    }

    res.json({
      valid: true,
      workspaceId: result.payload?.workspaceId,
      agentId: result.payload?.agentId,
      expiresAt: result.payload?.exp,
    });
  });

  // List files in workspace
  router.get('/workspaces/:workspaceId/files', async (req: Request, res: Response) => {
    try {
      const { workspaceId } = req.params;
      const { directory } = listFilesSchema.parse(req.query);

      const workspace = workspaceManager.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: 'Workspace not found' });
      }

      const files = await workspaceManager.getFiles(workspaceId, directory);

      workspaceManager.updateLastAccess(workspaceId);

      res.json({
        files,
        directory: directory || '.',
        count: files.length,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid request', details: error.errors });
      }
      res.status(500).json({
        error: 'Failed to list files',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  // Delete workspace
  router.delete('/workspaces/:workspaceId', async (req: Request, res: Response) => {
    try {
      const { workspaceId } = req.params;

      const workspace = workspaceManager.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: 'Workspace not found' });
      }

      await workspaceManager.deleteWorkspace(workspaceId);

      res.status(204).send();
    } catch (error) {
      res.status(500).json({
        error: 'Failed to delete workspace',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  return router;
}

export default createWorkspaceRoutes;
