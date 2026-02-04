import { Router, Request, Response } from 'express';
import { z } from 'zod';
import type {
  SessionStore,
  Session,
  ListSessionsOptions,
} from '../stores/sessions.js';
import {
  toSessionResponse,
  toSessionWithMessagesResponse,
} from '../stores/sessions.js';
import type { AgentStore } from '../types.js';

/**
 * Create session request schema
 */
const CreateSessionSchema = z.object({
  agentId: z.string().uuid(),
  channel: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

/**
 * Add message request schema
 */
const AddMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
});

/**
 * Create session routes
 */
export function createSessionRoutes(
  sessionStore: SessionStore,
  agentStore?: AgentStore
): Router {
  const router = Router();

  /**
   * POST /api/sessions
   * Create a new session
   */
  router.post('/', async (req: Request, res: Response) => {
    const result = CreateSessionSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: 'Validation error',
        message: result.error.errors[0]?.message || 'Invalid request body',
        details: result.error.errors,
      });
    }

    // Verify agent exists if agentStore is provided
    if (agentStore) {
      const agent = await agentStore.findById(result.data.agentId);
      if (!agent || agent.deletedAt) {
        return res.status(404).json({
          error: 'Not Found',
          message: `Agent ${result.data.agentId} not found`,
        });
      }
    }

    // Get userId from auth middleware if available
    const userId = (req as any).userId;

    const session = await sessionStore.create(result.data, userId);

    return res.status(201).json(toSessionResponse(session));
  });

  /**
   * GET /api/sessions
   * List sessions (optionally filtered by agentId)
   */
  router.get('/', async (req: Request, res: Response) => {
    const agentId = req.query.agentId as string | undefined;
    const status = req.query.status as string | undefined;
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = Math.min(parseInt(req.query.pageSize as string) || 20, 100);

    const options: ListSessionsOptions = {
      status: status as any,
      page,
      pageSize,
    };

    // Get userId from auth middleware if available
    const userId = (req as any).userId;

    let result;
    if (userId) {
      // If authenticated, show user's sessions
      result = await sessionStore.findByUserId(userId, { ...options, agentId });
    } else if (agentId) {
      // If not authenticated but agentId provided, filter by agent
      result = await sessionStore.findByAgentId(agentId, options);
    } else {
      // No filter - return empty for security
      result = { sessions: [], total: 0 };
    }

    return res.status(200).json({
      sessions: result.sessions.map(toSessionResponse),
      total: result.total,
      page,
      pageSize,
    });
  });

  /**
   * GET /api/sessions/:id
   * Get session by ID
   */
  router.get('/:id', async (req: Request, res: Response) => {
    const session = await sessionStore.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Session ${req.params.id} not found`,
      });
    }

    // Check ownership if authenticated
    const userId = (req as any).userId;
    if (userId && session.userId && session.userId !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to this session',
      });
    }

    return res.status(200).json(toSessionResponse(session));
  });

  /**
   * GET /api/sessions/:id/messages
   * Get session messages
   */
  router.get('/:id/messages', async (req: Request, res: Response) => {
    const session = await sessionStore.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Session ${req.params.id} not found`,
      });
    }

    // Check ownership if authenticated
    const userId = (req as any).userId;
    if (userId && session.userId && session.userId !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to this session',
      });
    }

    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
    const offset = parseInt(req.query.offset as string) || 0;

    const messages = await sessionStore.getMessages(req.params.id, { limit, offset });

    return res.status(200).json({
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: m.timestamp.toISOString(),
        metadata: m.metadata,
      })),
      total: session.messages.length,
      limit,
      offset,
    });
  });

  /**
   * POST /api/sessions/:id/messages
   * Add a message to a session
   */
  router.post('/:id/messages', async (req: Request, res: Response) => {
    const session = await sessionStore.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Session ${req.params.id} not found`,
      });
    }

    if (session.status !== 'active') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Cannot add messages to an ended session',
      });
    }

    // Check ownership if authenticated
    const userId = (req as any).userId;
    if (userId && session.userId && session.userId !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to this session',
      });
    }

    const result = AddMessageSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: 'Validation error',
        message: result.error.errors[0]?.message || 'Invalid request body',
        details: result.error.errors,
      });
    }

    const message = await sessionStore.addMessage(req.params.id, result.data);

    return res.status(201).json({
      id: message.id,
      role: message.role,
      content: message.content,
      timestamp: message.timestamp.toISOString(),
      metadata: message.metadata,
    });
  });

  /**
   * POST /api/sessions/:id/end
   * End a session
   */
  router.post('/:id/end', async (req: Request, res: Response) => {
    const session = await sessionStore.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Session ${req.params.id} not found`,
      });
    }

    if (session.status !== 'active') {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Session is already ended',
      });
    }

    // Check ownership if authenticated
    const userId = (req as any).userId;
    if (userId && session.userId && session.userId !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to this session',
      });
    }

    const updated = await sessionStore.end(req.params.id);

    if (!updated) {
      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to end session',
      });
    }

    return res.status(200).json(toSessionResponse(updated));
  });

  /**
   * GET /api/sessions/:id/export
   * Export session as markdown
   */
  router.get('/:id/export', async (req: Request, res: Response) => {
    const session = await sessionStore.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: `Session ${req.params.id} not found`,
      });
    }

    // Check ownership if authenticated
    const userId = (req as any).userId;
    if (userId && session.userId && session.userId !== userId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have access to this session',
      });
    }

    const format = req.query.format as string || 'markdown';

    if (format === 'json') {
      return res.status(200).json(toSessionWithMessagesResponse(session));
    }

    // Generate markdown
    const lines: string[] = [
      `# Session ${session.id}`,
      '',
      `**Agent**: ${session.agentId}`,
      `**Channel**: ${session.channel}`,
      `**Started**: ${session.startedAt.toISOString()}`,
      session.endedAt ? `**Ended**: ${session.endedAt.toISOString()}` : '',
      '',
      '---',
      '',
      '## Conversation',
      '',
    ];

    for (const msg of session.messages) {
      const roleLabel = msg.role === 'user' ? '**User**' : msg.role === 'assistant' ? '**Assistant**' : '**System**';
      lines.push(`### ${roleLabel} (${msg.timestamp.toISOString()})`);
      lines.push('');
      lines.push(msg.content);
      lines.push('');
    }

    const markdown = lines.filter(Boolean).join('\n');

    res.setHeader('Content-Type', 'text/markdown');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="session-${session.id}.md"`
    );
    return res.status(200).send(markdown);
  });

  return router;
}
