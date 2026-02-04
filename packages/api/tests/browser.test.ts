/**
 * Browser API Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server';
import type { Express } from 'express';

describe('Browser API', () => {
  let app: Express;
  let agentId: string;

  beforeEach(async () => {
    app = createApp({ logger: () => {} });

    // Create a test agent
    const agentResponse = await request(app)
      .post('/api/agents')
      .send({ name: 'Test Agent', persona: 'Test' });

    agentId = agentResponse.body.id;
  });

  describe('Session Management', () => {
    describe('POST /api/agents/:agentId/browser/sessions', () => {
      it('creates a new browser session', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/browser/sessions`)
          .send();

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body.agentId).toBe(agentId);
        expect(response.body.state).toBe('active');
        expect(response.body.currentUrl).toBe('about:blank');
      });

      it('creates session with empty history', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/browser/sessions`)
          .send();

        expect(response.body.history).toEqual([]);
        expect(response.body.historyIndex).toBe(-1);
      });

      it('sets timestamps on creation', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/browser/sessions`)
          .send();

        expect(response.body).toHaveProperty('createdAt');
        expect(response.body).toHaveProperty('lastActivityAt');
      });
    });

    describe('GET /api/agents/:agentId/browser/sessions', () => {
      it('returns empty list when no sessions', async () => {
        const response = await request(app)
          .get(`/api/agents/${agentId}/browser/sessions`);

        expect(response.status).toBe(200);
        expect(response.body.sessions).toEqual([]);
      });

      it('returns list of sessions for agent', async () => {
        // Create two sessions
        await request(app).post(`/api/agents/${agentId}/browser/sessions`).send();
        await request(app).post(`/api/agents/${agentId}/browser/sessions`).send();

        const response = await request(app)
          .get(`/api/agents/${agentId}/browser/sessions`);

        expect(response.status).toBe(200);
        expect(response.body.sessions).toHaveLength(2);
      });

      it('does not return destroyed sessions', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/browser/sessions`)
          .send();

        await request(app)
          .delete(`/api/browser/sessions/${createResponse.body.id}`);

        const response = await request(app)
          .get(`/api/agents/${agentId}/browser/sessions`);

        expect(response.body.sessions).toHaveLength(0);
      });
    });

    describe('GET /api/browser/sessions/:sessionId', () => {
      it('returns session by ID', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/browser/sessions`)
          .send();

        const response = await request(app)
          .get(`/api/browser/sessions/${createResponse.body.id}`);

        expect(response.status).toBe(200);
        expect(response.body.id).toBe(createResponse.body.id);
      });

      it('returns 404 for non-existent session', async () => {
        const response = await request(app)
          .get('/api/browser/sessions/non-existent');

        expect(response.status).toBe(404);
        expect(response.body.error).toBe('Session not found');
      });
    });

    describe('DELETE /api/browser/sessions/:sessionId', () => {
      it('destroys a session', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/browser/sessions`)
          .send();

        const response = await request(app)
          .delete(`/api/browser/sessions/${createResponse.body.id}`);

        expect(response.status).toBe(204);
      });
    });
  });

  describe('Navigation', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/browser/sessions`)
        .send();
      sessionId = response.body.id;
    });

    describe('POST /api/browser/sessions/:sessionId/navigate', () => {
      it('navigates to a URL', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://example.com' });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.url).toBe('https://example.com');
        expect(response.body.statusCode).toBe(200);
      });

      it('returns screenshot after navigation', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://example.com' });

        expect(response.body).toHaveProperty('screenshot');
        expect(typeof response.body.screenshot).toBe('string');
      });

      it('returns load time', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://example.com' });

        expect(response.body).toHaveProperty('loadTime');
        expect(typeof response.body.loadTime).toBe('number');
      });

      it('updates session URL', async () => {
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://example.com' });

        const sessionResponse = await request(app)
          .get(`/api/browser/sessions/${sessionId}`);

        expect(sessionResponse.body.currentUrl).toBe('https://example.com');
      });

      it('adds URL to history', async () => {
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://example.com' });

        const sessionResponse = await request(app)
          .get(`/api/browser/sessions/${sessionId}`);

        expect(sessionResponse.body.history).toContain('https://example.com');
        expect(sessionResponse.body.historyIndex).toBe(0);
      });

      it('validates URL format', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'not-a-url' });

        expect(response.status).toBe(400);
      });

      it('returns 404 for non-existent session', async () => {
        const response = await request(app)
          .post('/api/browser/sessions/non-existent/navigate')
          .send({ url: 'https://example.com' });

        expect(response.status).toBe(404);
      });
    });

    describe('POST /api/browser/sessions/:sessionId/back', () => {
      it('goes back in history', async () => {
        // Navigate to two pages
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://page1.com' });
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://page2.com' });

        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/back`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.url).toBe('https://page1.com');
      });

      it('fails when no history', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/back`);

        expect(response.body.success).toBe(false);
      });

      it('returns screenshot', async () => {
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://page1.com' });

        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/back`);

        expect(response.body).toHaveProperty('screenshot');
      });
    });

    describe('POST /api/browser/sessions/:sessionId/forward', () => {
      it('goes forward in history', async () => {
        // Navigate and go back
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://page1.com' });
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://page2.com' });
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/back`);

        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/forward`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.url).toBe('https://page2.com');
      });

      it('fails when at end of history', async () => {
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://page1.com' });

        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/forward`);

        expect(response.body.success).toBe(false);
      });
    });

    describe('POST /api/browser/sessions/:sessionId/reload', () => {
      it('reloads the page', async () => {
        await request(app)
          .post(`/api/browser/sessions/${sessionId}/navigate`)
          .send({ url: 'https://example.com' });

        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/reload`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.url).toBe('https://example.com');
      });

      it('returns screenshot', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/reload`);

        expect(response.body).toHaveProperty('screenshot');
      });
    });
  });

  describe('Screenshots', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/browser/sessions`)
        .send();
      sessionId = response.body.id;
    });

    describe('POST /api/browser/sessions/:sessionId/screenshot', () => {
      it('takes a screenshot', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/screenshot`)
          .send({});

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body).toHaveProperty('data');
        expect(response.body.format).toBe('png');
        expect(response.body.width).toBe(1280);
        expect(response.body.height).toBe(720);
      });

      it('supports fullPage option', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/screenshot`)
          .send({ fullPage: true });

        expect(response.body.height).toBe(2000);
      });

      it('returns 404 for non-existent session', async () => {
        const response = await request(app)
          .post('/api/browser/sessions/non-existent/screenshot')
          .send({});

        expect(response.status).toBe(404);
      });
    });
  });

  describe('Interactions', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/browser/sessions`)
        .send();
      sessionId = response.body.id;
    });

    describe('POST /api/browser/sessions/:sessionId/click', () => {
      it('clicks by coordinates', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/click`)
          .send({ x: 100, y: 200 });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      it('clicks by selector', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/click`)
          .send({ selector: 'button.submit' });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      it('returns screenshot after click', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/click`)
          .send({ x: 100, y: 200 });

        expect(response.body).toHaveProperty('screenshot');
      });
    });

    describe('POST /api/browser/sessions/:sessionId/type', () => {
      it('types text into an element', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/type`)
          .send({ selector: 'input[name="search"]', text: 'test query' });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.selector).toBe('input[name="search"]');
      });

      it('validates required fields', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/type`)
          .send({ selector: 'input' }); // Missing text

        expect(response.status).toBe(400);
      });
    });
  });

  describe('Content Extraction', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/browser/sessions`)
        .send();
      sessionId = response.body.id;

      // Navigate to a page
      await request(app)
        .post(`/api/browser/sessions/${sessionId}/navigate`)
        .send({ url: 'https://example.com' });
    });

    describe('POST /api/browser/sessions/:sessionId/extract/text', () => {
      it('extracts text from page', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/extract/text`)
          .send({});

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body).toHaveProperty('text');
        expect(response.body).toHaveProperty('length');
        expect(typeof response.body.text).toBe('string');
      });

      it('respects maxLength option', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/extract/text`)
          .send({ maxLength: 50 });

        expect(response.body.text.length).toBeLessThanOrEqual(50);
      });
    });

    describe('POST /api/browser/sessions/:sessionId/extract/links', () => {
      it('extracts links from page', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/extract/links`)
          .send({});

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body).toHaveProperty('links');
        expect(response.body).toHaveProperty('count');
        expect(Array.isArray(response.body.links)).toBe(true);
      });

      it('returns link properties', async () => {
        const response = await request(app)
          .post(`/api/browser/sessions/${sessionId}/extract/links`)
          .send({});

        const link = response.body.links[0];
        expect(link).toHaveProperty('text');
        expect(link).toHaveProperty('href');
        expect(link).toHaveProperty('isInternal');
      });
    });
  });
});
