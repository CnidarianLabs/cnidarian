import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type { AgentStore, AgentResponse, ErrorResponse } from '../types.js';
import { CreateAgentSchema, UpdateAgentSchema } from '../types.js';

const UuidSchema = z.string().uuid();

/**
 * Creates the agent routes
 */
export function createAgentRoutes(store: AgentStore): Router {
  const router = Router();

  // Helper to convert Agent to AgentResponse
  function toResponse(agent: {
    id: string;
    name: string;
    persona: string | null;
    model: string;
    systemPrompt: string | null;
    tools: string[];
    status: 'active' | 'idle' | 'error' | 'disabled';
    createdAt: Date;
    updatedAt: Date;
  }): AgentResponse {
    return {
      id: agent.id,
      name: agent.name,
      persona: agent.persona,
      model: agent.model,
      systemPrompt: agent.systemPrompt,
      tools: agent.tools,
      status: agent.status,
      createdAt: agent.createdAt.toISOString(),
      updatedAt: agent.updatedAt.toISOString(),
    };
  }

  // POST /api/agents - Create agent
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = CreateAgentSchema.safeParse(req.body);

      if (!result.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: result.error.errors.map(e => e.message).join(', '),
          statusCode: 400,
          details: result.error.errors,
        };
        return res.status(400).json(response);
      }

      const agent = await store.create(result.data);
      res.status(201).json(toResponse(agent));
    } catch (error) {
      next(error);
    }
  });

  // GET /api/agents - List agents
  router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 20));

      const { agents, total } = await store.findAll({ page, pageSize });

      res.json({
        agents: agents.map(toResponse),
        total,
        page,
        pageSize,
      });
    } catch (error) {
      next(error);
    }
  });

  // GET /api/agents/:id - Get agent by id
  router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const uuidResult = UuidSchema.safeParse(req.params.id);

      if (!uuidResult.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: 'Invalid agent ID format',
          statusCode: 400,
        };
        return res.status(400).json(response);
      }

      const agent = await store.findById(req.params.id);

      if (!agent) {
        const response: ErrorResponse = {
          error: 'Not Found',
          message: `Agent with id ${req.params.id} not found`,
          statusCode: 404,
        };
        return res.status(404).json(response);
      }

      res.json(toResponse(agent));
    } catch (error) {
      next(error);
    }
  });

  // PATCH /api/agents/:id - Update agent
  router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const uuidResult = UuidSchema.safeParse(req.params.id);

      if (!uuidResult.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: 'Invalid agent ID format',
          statusCode: 400,
        };
        return res.status(400).json(response);
      }

      const result = UpdateAgentSchema.safeParse(req.body);

      if (!result.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: result.error.errors.map(e => e.message).join(', '),
          statusCode: 400,
          details: result.error.errors,
        };
        return res.status(400).json(response);
      }

      const agent = await store.update(req.params.id, result.data);

      if (!agent) {
        const response: ErrorResponse = {
          error: 'Not Found',
          message: `Agent with id ${req.params.id} not found`,
          statusCode: 404,
        };
        return res.status(404).json(response);
      }

      res.json(toResponse(agent));
    } catch (error) {
      next(error);
    }
  });

  // DELETE /api/agents/:id - Soft delete agent
  router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const uuidResult = UuidSchema.safeParse(req.params.id);

      if (!uuidResult.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: 'Invalid agent ID format',
          statusCode: 400,
        };
        return res.status(400).json(response);
      }

      const deleted = await store.softDelete(req.params.id);

      if (!deleted) {
        const response: ErrorResponse = {
          error: 'Not Found',
          message: `Agent with id ${req.params.id} not found`,
          statusCode: 404,
        };
        return res.status(404).json(response);
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
