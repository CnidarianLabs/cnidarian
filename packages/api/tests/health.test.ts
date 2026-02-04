import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server.js';

describe('Health Endpoint', () => {
  const app = createApp();

  describe('GET /health', () => {
    it('returns 200 status code', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
    });

    it('returns status ok', async () => {
      const response = await request(app).get('/health');
      expect(response.body.status).toBe('ok');
    });

    it('includes server timestamp', async () => {
      const response = await request(app).get('/health');
      expect(response.body.timestamp).toBeDefined();
      expect(new Date(response.body.timestamp).getTime()).toBeLessThanOrEqual(Date.now());
    });

    it('includes version', async () => {
      const response = await request(app).get('/health');
      expect(response.body.version).toBe('0.1.0');
    });
  });
});

describe('CORS', () => {
  it('allows requests from configured origins', async () => {
    const app = createApp({ cors: { origin: 'http://localhost:3000' } });
    const response = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:3000');

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('allows all origins when configured with *', async () => {
    const app = createApp({ cors: { origin: '*' } });
    const response = await request(app)
      .get('/health')
      .set('Origin', 'http://example.com');

    expect(response.headers['access-control-allow-origin']).toBe('*');
  });

  it('handles preflight requests', async () => {
    const app = createApp({ cors: { origin: '*' } });
    const response = await request(app)
      .options('/health')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'GET');

    expect(response.status).toBe(204);
  });
});

describe('Error Handling', () => {
  it('returns 404 for unknown routes', async () => {
    const app = createApp();
    const response = await request(app).get('/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body.error).toBe('Not Found');
  });

  it('returns consistent error format', async () => {
    const app = createApp();
    const response = await request(app).get('/unknown-route');

    expect(response.body).toMatchObject({
      error: expect.any(String),
      message: expect.any(String),
      statusCode: 404,
    });
  });
});

describe('Request Logging', () => {
  it('logs request method and path', async () => {
    const logs: string[] = [];
    const app = createApp({
      logger: (message: string) => logs.push(message),
    });

    await request(app).get('/health');

    expect(logs.some(log => log.includes('GET') && log.includes('/health'))).toBe(true);
  });

  it('logs response status', async () => {
    const logs: string[] = [];
    const app = createApp({
      logger: (message: string) => logs.push(message),
    });

    await request(app).get('/health');

    expect(logs.some(log => log.includes('200'))).toBe(true);
  });
});

describe('Security Headers', () => {
  it('sets security headers via helmet', async () => {
    const app = createApp();
    const response = await request(app).get('/health');

    // Helmet sets various security headers
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });
});
