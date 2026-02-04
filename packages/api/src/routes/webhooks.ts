import { Router, Request, Response } from 'express';
import type { WebhookHandler, WebhookPayload } from '../types.js';

// Re-export types for convenience
export type { WebhookHandler, WebhookPayload };

/**
 * Webhook route configuration
 */
export interface WebhookRouteConfig {
  /** Handler function that processes webhooks */
  handler?: WebhookHandler;
}

/**
 * Default mock handler for development
 */
const mockHandler: WebhookHandler = async (payload) => {
  return {
    success: true,
    response: {
      text: `Received webhook: ${payload.text || payload.content || '(no text)'}`,
      metadata: { processed: true },
    },
  };
};

/**
 * Create webhook routes
 */
export function createWebhookRoutes(config: WebhookRouteConfig = {}): Router {
  const router = Router();
  const handler = config.handler || mockHandler;

  /**
   * POST /api/webhooks/inbound
   * Receive webhook from external service
   */
  router.post('/inbound', async (req: Request, res: Response) => {
    try {
      // Get raw body for signature verification
      const rawBody = JSON.stringify(req.body);

      // Convert headers to Record<string, string | undefined>
      const headers: Record<string, string | undefined> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        headers[key] = Array.isArray(value) ? value[0] : value;
      }

      const result = await handler(req.body as WebhookPayload, headers, rawBody);

      if (!result.success) {
        return res.status(400).json({
          error: 'Webhook processing failed',
          message: result.error,
        });
      }

      return res.status(200).json({
        success: true,
        response: result.response,
      });
    } catch (error) {
      console.error('Webhook error:', error);
      return res.status(500).json({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * POST /api/webhooks/inbound/:source
   * Receive webhook with source identifier
   */
  router.post('/inbound/:source', async (req: Request, res: Response) => {
    try {
      const source = req.params.source;
      const rawBody = JSON.stringify(req.body);

      // Add source to payload metadata
      const payload: WebhookPayload = {
        ...req.body,
        metadata: {
          ...(req.body.metadata || {}),
          source,
        },
      };

      const headers: Record<string, string | undefined> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        headers[key] = Array.isArray(value) ? value[0] : value;
      }

      const result = await handler(payload, headers, rawBody);

      if (!result.success) {
        return res.status(400).json({
          error: 'Webhook processing failed',
          message: result.error,
        });
      }

      return res.status(200).json({
        success: true,
        source,
        response: result.response,
      });
    } catch (error) {
      console.error('Webhook error:', error);
      return res.status(500).json({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * GET /api/webhooks/health
   * Health check for webhook endpoint
   */
  router.get('/health', (_req: Request, res: Response) => {
    return res.status(200).json({
      status: 'ok',
      endpoint: 'webhooks',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
