/**
 * Environment Management API Routes
 */
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  EnvironmentManager,
  createEnvironmentManager,
  createInMemoryEnvironmentStore,
  type EnvironmentTarget,
} from '../services/environments.js';

const router = Router();

// Create manager with in-memory store for now
// In production, this would be injected via dependency injection
let environmentManager: EnvironmentManager | null = null;

/**
 * Get or create environment manager
 */
function getManager(): EnvironmentManager {
  if (!environmentManager) {
    environmentManager = createEnvironmentManager(
      process.env.ENCRYPTION_KEY,
      createInMemoryEnvironmentStore()
    );
  }
  return environmentManager;
}

/**
 * Request schemas
 */
const CreateEnvironmentSchema = z.object({
  projectId: z.string().min(1, 'Project ID is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
});

const AddVariableSchema = z.object({
  key: z.string().min(1, 'Key is required').regex(/^[A-Z][A-Z0-9_]*$/, 'Key must be uppercase with underscores'),
  value: z.string(),
  targets: z.array(z.enum(['development', 'staging', 'production'])).min(1, 'At least one target required'),
  sensitive: z.boolean().optional(),
});

const UpdateVariableSchema = z.object({
  value: z.string().optional(),
  targets: z.array(z.enum(['development', 'staging', 'production'])).optional(),
  sensitive: z.boolean().optional(),
});

/**
 * POST /api/environments
 * Create a new environment
 */
router.post('/', async (req: Request, res: Response) => {
  const result = CreateEnvironmentSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: 'Invalid request',
      details: result.error.errors,
    });
  }

  const manager = getManager();
  const environment = await manager.createEnvironment(result.data);

  res.status(201).json({ environment });
});

/**
 * GET /api/environments
 * List environments for a project
 */
router.get('/', async (req: Request, res: Response) => {
  const projectId = req.query.projectId as string;

  if (!projectId) {
    return res.status(400).json({ error: 'projectId query parameter is required' });
  }

  const manager = getManager();
  const environments = await manager.getEnvironmentsByProject(projectId);

  res.json({ environments });
});

/**
 * GET /api/environments/:id
 * Get environment details with masked variables
 */
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  const manager = getManager();
  const environment = await manager.getEnvironment(id);

  if (!environment) {
    return res.status(404).json({ error: 'Environment not found' });
  }

  res.json({ environment });
});

/**
 * DELETE /api/environments/:id
 * Delete an environment
 */
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  const manager = getManager();
  const deleted = await manager.deleteEnvironment(id);

  if (!deleted) {
    return res.status(404).json({ error: 'Environment not found' });
  }

  res.status(204).send();
});

/**
 * POST /api/environments/:id/variables
 * Add a variable to an environment
 */
router.post('/:id/variables', async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = AddVariableSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: 'Invalid request',
      details: result.error.errors,
    });
  }

  const manager = getManager();

  try {
    const variable = await manager.addVariable(id, result.data);

    if (!variable) {
      return res.status(404).json({ error: 'Environment not found' });
    }

    res.status(201).json({ variable });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already exists')) {
      return res.status(409).json({ error: error.message });
    }
    throw error;
  }
});

/**
 * PATCH /api/environments/:id/variables/:variableId
 * Update a variable
 */
router.patch('/:id/variables/:variableId', async (req: Request, res: Response) => {
  const { id, variableId } = req.params;
  const result = UpdateVariableSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: 'Invalid request',
      details: result.error.errors,
    });
  }

  const manager = getManager();
  const variable = await manager.updateVariable(id, variableId, result.data);

  if (!variable) {
    return res.status(404).json({ error: 'Environment or variable not found' });
  }

  res.json({ variable });
});

/**
 * DELETE /api/environments/:id/variables/:variableId
 * Delete a variable
 */
router.delete('/:id/variables/:variableId', async (req: Request, res: Response) => {
  const { id, variableId } = req.params;

  const manager = getManager();
  const deleted = await manager.deleteVariable(id, variableId);

  if (!deleted) {
    return res.status(404).json({ error: 'Environment or variable not found' });
  }

  res.status(204).send();
});

/**
 * GET /api/environments/:id/export
 * Export environment as .env file content
 */
router.get('/:id/export', async (req: Request, res: Response) => {
  const { id } = req.params;
  const target = req.query.target as EnvironmentTarget | undefined;

  if (target && !['development', 'staging', 'production'].includes(target)) {
    return res.status(400).json({ error: 'Invalid target' });
  }

  const manager = getManager();
  const environment = await manager.getEnvironment(id);

  if (!environment) {
    return res.status(404).json({ error: 'Environment not found' });
  }

  const envContent = await manager.exportAsEnvFile(id, target);

  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Content-Disposition', `attachment; filename="${environment.name}.env"`);
  res.send(envContent);
});

// For testing - allows resetting the manager
export function resetEnvironmentManager(): void {
  environmentManager = null;
}

// For testing - allows setting a custom manager
export function setEnvironmentManager(manager: EnvironmentManager): void {
  environmentManager = manager;
}

export default router;
