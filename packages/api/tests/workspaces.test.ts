/**
 * Workspace API Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server';
import type { Express } from 'express';

describe('Workspace API', () => {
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

  describe('Workspace Management', () => {
    describe('POST /api/agents/:agentId/workspaces', () => {
      it('creates a new workspace', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'test-workspace' });

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body.agentId).toBe(agentId);
        expect(response.body.name).toBe('test-workspace');
        expect(response.body.status).toBe('creating');
      });

      it('creates workspace with auto-generated name', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        expect(response.status).toBe(201);
        expect(response.body.name).toMatch(/^workspace-/);
      });

      it('sets workspace path', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'my-project' });

        expect(response.body.path).toContain(agentId);
        expect(response.body.path).toContain('my-project');
      });

      it('sets createdAt timestamp', async () => {
        const response = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        expect(response.body).toHaveProperty('createdAt');
        expect(new Date(response.body.createdAt).getTime()).toBeLessThanOrEqual(Date.now());
      });
    });

    describe('GET /api/agents/:agentId/workspaces', () => {
      it('returns empty list when no workspaces', async () => {
        const response = await request(app)
          .get(`/api/agents/${agentId}/workspaces`);

        expect(response.status).toBe(200);
        expect(response.body.workspaces).toEqual([]);
        expect(response.body.count).toBe(0);
      });

      it('returns list of workspaces for agent', async () => {
        // Create two workspaces
        await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'ws1' });
        await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'ws2' });

        const response = await request(app)
          .get(`/api/agents/${agentId}/workspaces`);

        expect(response.status).toBe(200);
        expect(response.body.workspaces).toHaveLength(2);
        expect(response.body.count).toBe(2);
      });

      it('filters workspaces by agent', async () => {
        // Create workspace for our agent
        await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'ws1' });

        // Create another agent and workspace
        const agent2Response = await request(app)
          .post('/api/agents')
          .send({ name: 'Agent 2' });
        await request(app)
          .post(`/api/agents/${agent2Response.body.id}/workspaces`)
          .send({ name: 'ws2' });

        const response = await request(app)
          .get(`/api/agents/${agentId}/workspaces`);

        expect(response.body.workspaces).toHaveLength(1);
        expect(response.body.workspaces[0].name).toBe('ws1');
      });
    });

    describe('GET /api/workspaces/:workspaceId', () => {
      it('returns workspace by ID', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'test-ws' });

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);

        expect(response.status).toBe(200);
        expect(response.body.id).toBe(createResponse.body.id);
        expect(response.body.name).toBe('test-ws');
        expect(response.body.agentId).toBe(agentId);
      });

      it('returns 404 for non-existent workspace', async () => {
        const response = await request(app)
          .get('/api/workspaces/non-existent');

        expect(response.status).toBe(404);
        expect(response.body.error).toBe('Workspace not found');
      });

      it('includes metadata in response', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);

        expect(response.body).toHaveProperty('metadata');
      });
    });

    describe('DELETE /api/workspaces/:workspaceId', () => {
      it('deletes a workspace', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        const response = await request(app)
          .delete(`/api/workspaces/${createResponse.body.id}`);

        expect(response.status).toBe(204);

        // Verify workspace is deleted
        const getResponse = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);
        expect(getResponse.status).toBe(404);
      });

      it('returns 404 for non-existent workspace', async () => {
        const response = await request(app)
          .delete('/api/workspaces/non-existent');

        expect(response.status).toBe(404);
      });
    });
  });

  describe('Code-Server Integration', () => {
    describe('GET /api/workspaces/:workspaceId/url', () => {
      it('returns code-server URL for active workspace', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'test-ws' });

        // Wait for workspace to become active
        await new Promise((resolve) => setTimeout(resolve, 150));

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/url`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('url');
        expect(response.body.url).toContain('token=');
        expect(response.body).toHaveProperty('expiresIn');
        expect(response.body.workspace.id).toBe(createResponse.body.id);
      });

      it('returns 400 for workspace not ready', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'test-ws' });

        // Don't wait - workspace still creating
        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/url`);

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('Workspace not ready');
      });

      it('returns 404 for non-existent workspace', async () => {
        const response = await request(app)
          .get('/api/workspaces/non-existent/url');

        expect(response.status).toBe(404);
      });

      it('URL contains workspace folder path', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({ name: 'my-project' });

        await new Promise((resolve) => setTimeout(resolve, 150));

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/url`);

        expect(response.body.url).toContain('folder=');
        expect(response.body.url).toContain('my-project');
      });

      it('updates lastAccessedAt when getting URL', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        await new Promise((resolve) => setTimeout(resolve, 150));

        const getResponse1 = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);
        const lastAccess1 = new Date(getResponse1.body.lastAccessedAt).getTime();

        await new Promise((resolve) => setTimeout(resolve, 50));

        await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/url`);

        const getResponse2 = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);
        const lastAccess2 = new Date(getResponse2.body.lastAccessedAt).getTime();

        expect(lastAccess2).toBeGreaterThan(lastAccess1);
      });
    });

    describe('POST /api/workspaces/verify-token', () => {
      it('verifies valid token', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        await new Promise((resolve) => setTimeout(resolve, 150));

        const urlResponse = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/url`);

        // Extract token from URL
        const url = new URL(urlResponse.body.url);
        const token = url.searchParams.get('token');

        const response = await request(app)
          .post('/api/workspaces/verify-token')
          .send({ token });

        expect(response.status).toBe(200);
        expect(response.body.valid).toBe(true);
        expect(response.body.workspaceId).toBe(createResponse.body.id);
        expect(response.body.agentId).toBe(agentId);
      });

      it('rejects invalid token', async () => {
        const response = await request(app)
          .post('/api/workspaces/verify-token')
          .send({ token: 'invalid-token' });

        expect(response.status).toBe(401);
        expect(response.body.valid).toBe(false);
      });

      it('returns 400 without token', async () => {
        const response = await request(app)
          .post('/api/workspaces/verify-token')
          .send({});

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('Token required');
      });
    });
  });

  describe('File Operations', () => {
    describe('GET /api/workspaces/:workspaceId/files', () => {
      it('lists files in workspace', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/files`);

        expect(response.status).toBe(200);
        expect(response.body.files).toBeInstanceOf(Array);
        expect(response.body).toHaveProperty('count');
        expect(response.body.directory).toBe('.');
      });

      it('returns file properties', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/files`);

        const file = response.body.files[0];
        expect(file).toHaveProperty('name');
        expect(file).toHaveProperty('path');
        expect(file).toHaveProperty('isDirectory');
        expect(file).toHaveProperty('size');
        expect(file).toHaveProperty('modifiedAt');
      });

      it('supports directory parameter', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        const response = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/files`)
          .query({ directory: 'src' });

        expect(response.status).toBe(200);
        expect(response.body.directory).toBe('src');
      });

      it('returns 404 for non-existent workspace', async () => {
        const response = await request(app)
          .get('/api/workspaces/non-existent/files');

        expect(response.status).toBe(404);
      });

      it('updates lastAccessedAt when listing files', async () => {
        const createResponse = await request(app)
          .post(`/api/agents/${agentId}/workspaces`)
          .send({});

        const getResponse1 = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);
        const lastAccess1 = new Date(getResponse1.body.lastAccessedAt).getTime();

        await new Promise((resolve) => setTimeout(resolve, 50));

        await request(app)
          .get(`/api/workspaces/${createResponse.body.id}/files`);

        const getResponse2 = await request(app)
          .get(`/api/workspaces/${createResponse.body.id}`);
        const lastAccess2 = new Date(getResponse2.body.lastAccessedAt).getTime();

        expect(lastAccess2).toBeGreaterThan(lastAccess1);
      });
    });
  });
});
