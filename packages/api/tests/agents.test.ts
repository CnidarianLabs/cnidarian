import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server.js';
import { createInMemoryAgentStore } from '../src/stores/memory.js';

describe('Agent CRUD Endpoints', () => {
  let app: ReturnType<typeof createApp>;
  let store: ReturnType<typeof createInMemoryAgentStore>;

  beforeEach(() => {
    store = createInMemoryAgentStore();
    app = createApp({ agentStore: store });
  });

  describe('POST /api/agents', () => {
    it('creates agent with valid data', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ name: 'Test Agent', persona: 'ARCHITECT' });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.name).toBe('Test Agent');
      expect(response.body.persona).toBe('ARCHITECT');
      expect(response.body.status).toBe('idle');
    });

    it('creates agent with default model', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ name: 'Test Agent' });

      expect(response.status).toBe(201);
      expect(response.body.model).toBe('qwen2.5:72b');
    });

    it('returns 400 for missing name', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ persona: 'ARCHITECT' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('returns 400 for empty name', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ name: '' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('returns 400 for name exceeding max length', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ name: 'a'.repeat(101) });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('accepts tools array', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ name: 'Test Agent', tools: ['search', 'calculator'] });

      expect(response.status).toBe(201);
      expect(response.body.tools).toEqual(['search', 'calculator']);
    });

    it('accepts system prompt', async () => {
      const response = await request(app)
        .post('/api/agents')
        .send({ name: 'Test Agent', systemPrompt: 'You are a helpful assistant.' });

      expect(response.status).toBe(201);
      expect(response.body.systemPrompt).toBe('You are a helpful assistant.');
    });
  });

  describe('GET /api/agents', () => {
    beforeEach(async () => {
      // Create some test agents
      await store.create({ name: 'Agent 1' });
      await store.create({ name: 'Agent 2' });
      await store.create({ name: 'Agent 3' });
    });

    it('returns paginated list of agents', async () => {
      const response = await request(app).get('/api/agents');

      expect(response.status).toBe(200);
      expect(response.body.agents).toHaveLength(3);
      expect(response.body.total).toBe(3);
      expect(response.body.page).toBe(1);
      expect(response.body.pageSize).toBe(20);
    });

    it('supports page parameter', async () => {
      const response = await request(app)
        .get('/api/agents')
        .query({ page: 2, pageSize: 1 });

      expect(response.status).toBe(200);
      expect(response.body.agents).toHaveLength(1);
      expect(response.body.page).toBe(2);
    });

    it('supports pageSize parameter', async () => {
      const response = await request(app)
        .get('/api/agents')
        .query({ pageSize: 2 });

      expect(response.status).toBe(200);
      expect(response.body.agents).toHaveLength(2);
      expect(response.body.pageSize).toBe(2);
    });

    it('excludes soft-deleted agents', async () => {
      const agents = await store.findAll();
      await store.softDelete(agents.agents[0].id);

      const response = await request(app).get('/api/agents');

      expect(response.status).toBe(200);
      expect(response.body.agents).toHaveLength(2);
      expect(response.body.total).toBe(2);
    });

    it('returns empty list when no agents', async () => {
      const freshStore = createInMemoryAgentStore();
      const freshApp = createApp({ agentStore: freshStore });

      const response = await request(freshApp).get('/api/agents');

      expect(response.status).toBe(200);
      expect(response.body.agents).toHaveLength(0);
      expect(response.body.total).toBe(0);
    });
  });

  describe('GET /api/agents/:id', () => {
    it('returns agent by id', async () => {
      const created = await store.create({ name: 'Test Agent' });

      const response = await request(app).get(`/api/agents/${created.id}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(created.id);
      expect(response.body.name).toBe('Test Agent');
    });

    it('returns 404 for non-existent id', async () => {
      const response = await request(app).get('/api/agents/00000000-0000-0000-0000-000000000000');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not Found');
    });

    it('returns 404 for deleted agent', async () => {
      const created = await store.create({ name: 'Test Agent' });
      await store.softDelete(created.id);

      const response = await request(app).get(`/api/agents/${created.id}`);

      expect(response.status).toBe(404);
    });

    it('returns 400 for invalid uuid', async () => {
      const response = await request(app).get('/api/agents/invalid-uuid');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('PATCH /api/agents/:id', () => {
    it('updates agent name', async () => {
      const created = await store.create({ name: 'Test Agent' });

      const response = await request(app)
        .patch(`/api/agents/${created.id}`)
        .send({ name: 'Updated Agent' });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Updated Agent');
    });

    it('updates agent status', async () => {
      const created = await store.create({ name: 'Test Agent' });

      const response = await request(app)
        .patch(`/api/agents/${created.id}`)
        .send({ status: 'active' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('active');
    });

    it('updates multiple fields', async () => {
      const created = await store.create({ name: 'Test Agent' });

      const response = await request(app)
        .patch(`/api/agents/${created.id}`)
        .send({
          name: 'Updated Agent',
          persona: 'ORACLE',
          model: 'gpt-4',
        });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Updated Agent');
      expect(response.body.persona).toBe('ORACLE');
      expect(response.body.model).toBe('gpt-4');
    });

    it('returns 404 for non-existent id', async () => {
      const response = await request(app)
        .patch('/api/agents/00000000-0000-0000-0000-000000000000')
        .send({ name: 'Updated' });

      expect(response.status).toBe(404);
    });

    it('returns 400 for invalid status', async () => {
      const created = await store.create({ name: 'Test Agent' });

      const response = await request(app)
        .patch(`/api/agents/${created.id}`)
        .send({ status: 'invalid-status' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('updates updatedAt timestamp', async () => {
      const created = await store.create({ name: 'Test Agent' });
      const originalUpdatedAt = created.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));

      const response = await request(app)
        .patch(`/api/agents/${created.id}`)
        .send({ name: 'Updated Agent' });

      expect(response.status).toBe(200);
      expect(new Date(response.body.updatedAt).getTime())
        .toBeGreaterThan(new Date(originalUpdatedAt).getTime());
    });
  });

  describe('DELETE /api/agents/:id', () => {
    it('soft deletes agent and returns 204', async () => {
      const created = await store.create({ name: 'Test Agent' });

      const response = await request(app).delete(`/api/agents/${created.id}`);

      expect(response.status).toBe(204);

      // Verify agent is soft deleted
      const getResponse = await request(app).get(`/api/agents/${created.id}`);
      expect(getResponse.status).toBe(404);
    });

    it('returns 404 for non-existent id', async () => {
      const response = await request(app).delete('/api/agents/00000000-0000-0000-0000-000000000000');

      expect(response.status).toBe(404);
    });

    it('returns 404 when deleting already deleted agent', async () => {
      const created = await store.create({ name: 'Test Agent' });
      await store.softDelete(created.id);

      const response = await request(app).delete(`/api/agents/${created.id}`);

      expect(response.status).toBe(404);
    });
  });
});
