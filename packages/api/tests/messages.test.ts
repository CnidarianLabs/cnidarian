import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server.js';
import { createInMemoryAgentStore } from '../src/stores/memory.js';
import { createMockOrchestratorProvider } from '../src/providers/orchestrator.js';
import type { AgentStore } from '../src/types.js';

describe('Message Endpoint', () => {
  let app: ReturnType<typeof createApp>;
  let store: ReturnType<typeof createInMemoryAgentStore>;
  let orchestratorProvider: ReturnType<typeof createMockOrchestratorProvider>;
  let agentId: string;

  beforeEach(async () => {
    store = createInMemoryAgentStore();
    orchestratorProvider = createMockOrchestratorProvider();
    app = createApp({
      agentStore: store,
      orchestratorProvider,
    });

    // Create a test agent
    const agent = await store.create({ name: 'Test Agent' });
    agentId = agent.id;
  });

  describe('POST /api/agents/:id/message', () => {
    it('sends message and returns response', async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'Hello, agent!' });

      expect(response.status).toBe(200);
      expect(response.body.response).toBeDefined();
      expect(typeof response.body.response).toBe('string');
    });

    it('creates new session if not provided', async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'Hello' });

      expect(response.status).toBe(200);
      expect(response.body.sessionId).toBeDefined();
      expect(typeof response.body.sessionId).toBe('string');
    });

    it('uses existing session if provided', async () => {
      const sessionId = '550e8400-e29b-41d4-a716-446655440000';

      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'Hello', sessionId });

      expect(response.status).toBe(200);
      expect(response.body.sessionId).toBe(sessionId);
    });

    it('returns tools used in response', async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'What is 2 + 2?' });

      expect(response.status).toBe(200);
      expect(response.body.toolsUsed).toBeDefined();
      expect(Array.isArray(response.body.toolsUsed)).toBe(true);
    });

    it('returns 404 for non-existent agent', async () => {
      const response = await request(app)
        .post('/api/agents/00000000-0000-0000-0000-000000000000/message')
        .send({ text: 'Hello' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not Found');
    });

    it('returns 400 for empty text', async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: '' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('returns 400 for missing text', async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('returns 400 for invalid session id format', async () => {
      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'Hello', sessionId: 'not-a-uuid' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });

    it('accepts metadata in request', async () => {
      const metadata = { source: 'test', userId: '123' };

      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'Hello', metadata });

      expect(response.status).toBe(200);
      // Metadata is passed to orchestrator but not returned
    });

    it('returns 404 for deleted agent', async () => {
      await store.softDelete(agentId);

      const response = await request(app)
        .post(`/api/agents/${agentId}/message`)
        .send({ text: 'Hello' });

      expect(response.status).toBe(404);
    });
  });
});
