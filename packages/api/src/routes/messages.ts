import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type { AgentStore, ErrorResponse } from '../types.js';
import { SendMessageSchema } from '../types.js';
import type { OrchestratorProvider } from '../providers/orchestrator.js';

const UuidSchema = z.string().uuid();

/**
 * Creates the message routes
 */
export function createMessageRoutes(
  agentStore: AgentStore,
  orchestratorProvider: OrchestratorProvider
): Router {
  const router = Router({ mergeParams: true });

  // POST /api/agents/:id/message - Send message to agent
  router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const agentId = req.params.id;

      // Validate agent ID
      const uuidResult = UuidSchema.safeParse(agentId);
      if (!uuidResult.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: 'Invalid agent ID format',
          statusCode: 400,
        };
        return res.status(400).json(response);
      }

      // Validate request body
      const bodyResult = SendMessageSchema.safeParse(req.body);
      if (!bodyResult.success) {
        const response: ErrorResponse = {
          error: 'Validation Error',
          message: bodyResult.error.errors.map(e => e.message).join(', '),
          statusCode: 400,
          details: bodyResult.error.errors,
        };
        return res.status(400).json(response);
      }

      // Find agent
      const agent = await agentStore.findById(agentId);
      if (!agent) {
        const response: ErrorResponse = {
          error: 'Not Found',
          message: `Agent with id ${agentId} not found`,
          statusCode: 404,
        };
        return res.status(404).json(response);
      }

      // Send message through orchestrator
      const result = await orchestratorProvider.sendMessage(agent, bodyResult.data);

      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
