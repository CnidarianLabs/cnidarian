import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import {
  createWebhookRoutes,
  type WebhookHandler,
} from '../src/routes/webhooks.js';

function createTestApp(handler?: WebhookHandler) {
  const app = express();
  app.use(express.json());
  app.use('/api/webhooks', createWebhookRoutes({ handler }));
  return app;
}

describe('Webhook Routes', () => {
  describe('POST /api/webhooks/inbound', () => {
    it('processes webhook with default handler', async () => {
      const app = createTestApp();

      const response = await request(app)
        .post('/api/webhooks/inbound')
        .send({ text: 'Hello from external service' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.response.text).toContain('Hello from external service');
    });

    it('processes webhook with custom handler', async () => {
      const handler: WebhookHandler = vi.fn().mockResolvedValue({
        success: true,
        response: { text: 'Custom response', metadata: { custom: true } },
      });

      const app = createTestApp(handler);

      const response = await request(app)
        .post('/api/webhooks/inbound')
        .send({ userId: 'user-123', text: 'Hello' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.response.text).toBe('Custom response');
      expect(handler).toHaveBeenCalledWith(
        { userId: 'user-123', text: 'Hello' },
        expect.any(Object),
        expect.any(String)
      );
    });

    it('passes headers to handler', async () => {
      const handler: WebhookHandler = vi.fn().mockResolvedValue({
        success: true,
        response: { text: 'ok' },
      });

      const app = createTestApp(handler);

      await request(app)
        .post('/api/webhooks/inbound')
        .set('X-Custom-Header', 'custom-value')
        .set('X-User-Id', 'header-user')
        .send({ text: 'Hello' });

      expect(handler).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          'x-custom-header': 'custom-value',
          'x-user-id': 'header-user',
        }),
        expect.anything()
      );
    });

    it('returns 400 when handler fails', async () => {
      const handler: WebhookHandler = vi.fn().mockResolvedValue({
        success: false,
        error: 'Invalid signature',
      });

      const app = createTestApp(handler);

      const response = await request(app)
        .post('/api/webhooks/inbound')
        .send({ text: 'Hello' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Webhook processing failed');
      expect(response.body.message).toBe('Invalid signature');
    });

    it('returns 500 when handler throws', async () => {
      const handler: WebhookHandler = vi.fn().mockRejectedValue(
        new Error('Internal error')
      );

      const app = createTestApp(handler);

      const response = await request(app)
        .post('/api/webhooks/inbound')
        .send({ text: 'Hello' });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Internal server error');
      expect(response.body.message).toBe('Internal error');
    });

    it('handles empty body', async () => {
      const app = createTestApp();

      const response = await request(app)
        .post('/api/webhooks/inbound')
        .send({});

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.response.text).toContain('(no text)');
    });

    it('handles content field as alias for text', async () => {
      const app = createTestApp();

      const response = await request(app)
        .post('/api/webhooks/inbound')
        .send({ content: 'Message via content field' });

      expect(response.status).toBe(200);
      expect(response.body.response.text).toContain('Message via content field');
    });
  });

  describe('POST /api/webhooks/inbound/:source', () => {
    it('includes source in response', async () => {
      const handler: WebhookHandler = vi.fn().mockResolvedValue({
        success: true,
        response: { text: 'ok' },
      });

      const app = createTestApp(handler);

      const response = await request(app)
        .post('/api/webhooks/inbound/github')
        .send({ text: 'Push event' });

      expect(response.status).toBe(200);
      expect(response.body.source).toBe('github');
    });

    it('adds source to payload metadata', async () => {
      const handler: WebhookHandler = vi.fn().mockResolvedValue({
        success: true,
        response: { text: 'ok' },
      });

      const app = createTestApp(handler);

      await request(app)
        .post('/api/webhooks/inbound/stripe')
        .send({ text: 'Payment received', metadata: { amount: 100 } });

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Payment received',
          metadata: { amount: 100, source: 'stripe' },
        }),
        expect.anything(),
        expect.anything()
      );
    });

    it('returns 400 when handler fails', async () => {
      const handler: WebhookHandler = vi.fn().mockResolvedValue({
        success: false,
        error: 'Invalid payload',
      });

      const app = createTestApp(handler);

      const response = await request(app)
        .post('/api/webhooks/inbound/custom')
        .send({ text: 'Hello' });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid payload');
    });
  });

  describe('GET /api/webhooks/health', () => {
    it('returns health status', async () => {
      const app = createTestApp();

      const response = await request(app).get('/api/webhooks/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body.endpoint).toBe('webhooks');
      expect(response.body.timestamp).toBeDefined();
    });
  });
});
