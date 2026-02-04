/**
 * Tests for Environment Management API Routes
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server.js';
import { resetEnvironmentManager } from '../../src/routes/environments.js';

describe('Environments API Routes', () => {
  const app = createApp();

  beforeEach(() => {
    resetEnvironmentManager();
  });

  afterEach(() => {
    resetEnvironmentManager();
  });

  describe('POST /api/environments', () => {
    it('creates a new environment', async () => {
      const response = await request(app)
        .post('/api/environments')
        .send({
          projectId: 'proj_123',
          name: 'Production',
          description: 'Production environment',
        })
        .expect(201);

      expect(response.body.environment.id).toBeDefined();
      expect(response.body.environment.projectId).toBe('proj_123');
      expect(response.body.environment.name).toBe('Production');
      expect(response.body.environment.description).toBe('Production environment');
      expect(response.body.environment.variables).toEqual([]);
    });

    it('returns 400 for missing projectId', async () => {
      const response = await request(app)
        .post('/api/environments')
        .send({
          name: 'Test',
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid request');
    });

    it('returns 400 for missing name', async () => {
      const response = await request(app)
        .post('/api/environments')
        .send({
          projectId: 'proj_123',
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid request');
    });
  });

  describe('GET /api/environments', () => {
    it('lists environments for project', async () => {
      // Create environments
      await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Dev' });
      await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Prod' });
      await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_2', name: 'Test' });

      const response = await request(app)
        .get('/api/environments?projectId=proj_1')
        .expect(200);

      expect(response.body.environments).toHaveLength(2);
    });

    it('returns 400 without projectId', async () => {
      const response = await request(app)
        .get('/api/environments')
        .expect(400);

      expect(response.body.error).toContain('projectId');
    });

    it('returns empty array for project with no environments', async () => {
      const response = await request(app)
        .get('/api/environments?projectId=non-existent')
        .expect(200);

      expect(response.body.environments).toEqual([]);
    });
  });

  describe('GET /api/environments/:id', () => {
    it('gets environment with masked variables', async () => {
      // Create environment
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      // Add variable
      await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'SECRET_KEY',
          value: 'super-secret-value-12345',
          targets: ['production'],
          sensitive: true,
        });

      const response = await request(app)
        .get(`/api/environments/${envId}`)
        .expect(200);

      expect(response.body.environment.variables).toHaveLength(1);
      expect(response.body.environment.variables[0].key).toBe('SECRET_KEY');
      expect(response.body.environment.variables[0].valueHint).toBe('****2345');
    });

    it('returns 404 for non-existent environment', async () => {
      const response = await request(app)
        .get('/api/environments/non-existent')
        .expect(404);

      expect(response.body.error).toBe('Environment not found');
    });
  });

  describe('DELETE /api/environments/:id', () => {
    it('deletes environment', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      await request(app)
        .delete(`/api/environments/${envId}`)
        .expect(204);

      await request(app)
        .get(`/api/environments/${envId}`)
        .expect(404);
    });

    it('returns 404 for non-existent environment', async () => {
      await request(app)
        .delete('/api/environments/non-existent')
        .expect(404);
    });
  });

  describe('POST /api/environments/:id/variables', () => {
    it('adds variable to environment', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      const response = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'DATABASE_URL',
          value: 'postgres://localhost:5432/db',
          targets: ['production', 'staging'],
        })
        .expect(201);

      expect(response.body.variable.key).toBe('DATABASE_URL');
      expect(response.body.variable.targets).toEqual(['production', 'staging']);
      expect(response.body.variable.sensitive).toBe(true);
    });

    it('rejects invalid key format', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      const response = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'invalid-key', // Must be uppercase
          value: 'value',
          targets: ['production'],
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid request');
    });

    it('rejects empty targets', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      const response = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'value',
          targets: [],
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid request');
    });

    it('returns 409 for duplicate key', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'value1',
          targets: ['production'],
        });

      const response = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'value2',
          targets: ['production'],
        })
        .expect(409);

      expect(response.body.error).toContain('already exists');
    });

    it('returns 404 for non-existent environment', async () => {
      await request(app)
        .post('/api/environments/non-existent/variables')
        .send({
          key: 'API_KEY',
          value: 'value',
          targets: ['production'],
        })
        .expect(404);
    });
  });

  describe('PATCH /api/environments/:id/variables/:variableId', () => {
    it('updates variable value', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      const varRes = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'old-value-12345',
          targets: ['production'],
        });

      const varId = varRes.body.variable.id;

      const response = await request(app)
        .patch(`/api/environments/${envId}/variables/${varId}`)
        .send({
          value: 'new-value-67890',
        })
        .expect(200);

      expect(response.body.variable.valueHint).toBe('****7890');
    });

    it('updates variable targets', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      const varRes = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'value',
          targets: ['production'],
        });

      const varId = varRes.body.variable.id;

      const response = await request(app)
        .patch(`/api/environments/${envId}/variables/${varId}`)
        .send({
          targets: ['production', 'staging', 'development'],
        })
        .expect(200);

      expect(response.body.variable.targets).toEqual(['production', 'staging', 'development']);
    });

    it('returns 404 for non-existent variable', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      await request(app)
        .patch(`/api/environments/${envId}/variables/non-existent`)
        .send({ value: 'new-value' })
        .expect(404);
    });
  });

  describe('DELETE /api/environments/:id/variables/:variableId', () => {
    it('deletes variable', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      const varRes = await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'value',
          targets: ['production'],
        });

      const varId = varRes.body.variable.id;

      await request(app)
        .delete(`/api/environments/${envId}/variables/${varId}`)
        .expect(204);

      const getRes = await request(app)
        .get(`/api/environments/${envId}`);

      expect(getRes.body.environment.variables).toHaveLength(0);
    });

    it('returns 404 for non-existent variable', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      await request(app)
        .delete(`/api/environments/${envId}/variables/non-existent`)
        .expect(404);
    });
  });

  describe('GET /api/environments/:id/export', () => {
    it('exports environment as .env file', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Production' });

      const envId = createRes.body.environment.id;

      await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'DATABASE_URL',
          value: 'postgres://localhost:5432/db',
          targets: ['production'],
        });

      await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'API_KEY',
          value: 'sk_live_abc123',
          targets: ['production'],
        });

      const response = await request(app)
        .get(`/api/environments/${envId}/export`)
        .expect(200);

      expect(response.headers['content-type']).toContain('text/plain');
      expect(response.headers['content-disposition']).toContain('Production.env');
      expect(response.text).toContain('DATABASE_URL=postgres://localhost:5432/db');
      expect(response.text).toContain('API_KEY=sk_live_abc123');
    });

    it('filters by target', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'PROD_VAR',
          value: 'prod-value',
          targets: ['production'],
        });

      await request(app)
        .post(`/api/environments/${envId}/variables`)
        .send({
          key: 'DEV_VAR',
          value: 'dev-value',
          targets: ['development'],
        });

      const response = await request(app)
        .get(`/api/environments/${envId}/export?target=production`)
        .expect(200);

      expect(response.text).toContain('PROD_VAR=prod-value');
      expect(response.text).not.toContain('DEV_VAR');
    });

    it('returns 400 for invalid target', async () => {
      const createRes = await request(app)
        .post('/api/environments')
        .send({ projectId: 'proj_1', name: 'Test' });

      const envId = createRes.body.environment.id;

      await request(app)
        .get(`/api/environments/${envId}/export?target=invalid`)
        .expect(400);
    });

    it('returns 404 for non-existent environment', async () => {
      await request(app)
        .get('/api/environments/non-existent/export')
        .expect(404);
    });
  });
});
