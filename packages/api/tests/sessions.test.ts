import { describe, it, expect, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createSessionRoutes } from '../src/routes/sessions.js';
import {
  createInMemorySessionStore,
  type SessionStore,
} from '../src/stores/sessions.js';
import { createInMemoryAgentStore } from '../src/stores/memory.js';
import type { AgentStore } from '../src/types.js';

function createTestApp(sessionStore: SessionStore, agentStore?: AgentStore) {
  const app = express();
  app.use(express.json());
  app.use('/api/sessions', createSessionRoutes(sessionStore, agentStore));
  return app;
}

describe('Session Routes', () => {
  let sessionStore: SessionStore;
  let agentStore: AgentStore;
  let testAgentId: string;

  beforeEach(async () => {
    sessionStore = createInMemorySessionStore();
    agentStore = createInMemoryAgentStore();

    // Create a test agent
    const agent = await agentStore.create({ name: 'Test Agent' });
    testAgentId = agent.id;
  });

  describe('POST /api/sessions', () => {
    it('creates a new session', async () => {
      const app = createTestApp(sessionStore, agentStore);

      const response = await request(app)
        .post('/api/sessions')
        .send({ agentId: testAgentId });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.agentId).toBe(testAgentId);
      expect(response.body.status).toBe('active');
      expect(response.body.channel).toBe('api');
    });

    it('creates session with custom channel', async () => {
      const app = createTestApp(sessionStore, agentStore);

      const response = await request(app)
        .post('/api/sessions')
        .send({ agentId: testAgentId, channel: 'telegram' });

      expect(response.status).toBe(201);
      expect(response.body.channel).toBe('telegram');
    });

    it('creates session with metadata', async () => {
      const app = createTestApp(sessionStore, agentStore);

      const response = await request(app)
        .post('/api/sessions')
        .send({
          agentId: testAgentId,
          metadata: { source: 'test', priority: 'high' },
        });

      expect(response.status).toBe(201);
      expect(response.body.metadata).toEqual({ source: 'test', priority: 'high' });
    });

    it('returns 400 for invalid agentId', async () => {
      const app = createTestApp(sessionStore, agentStore);

      const response = await request(app)
        .post('/api/sessions')
        .send({ agentId: 'not-a-uuid' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation error');
    });

    it('returns 404 for non-existent agent', async () => {
      const app = createTestApp(sessionStore, agentStore);

      const response = await request(app)
        .post('/api/sessions')
        .send({ agentId: '00000000-0000-0000-0000-000000000000' });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/sessions', () => {
    it('returns empty list when no sessions', async () => {
      const app = createTestApp(sessionStore);

      const response = await request(app)
        .get('/api/sessions')
        .query({ agentId: testAgentId });

      expect(response.status).toBe(200);
      expect(response.body.sessions).toEqual([]);
      expect(response.body.total).toBe(0);
    });

    it('returns sessions filtered by agentId', async () => {
      const app = createTestApp(sessionStore);

      // Create sessions
      await sessionStore.create({ agentId: testAgentId });
      await sessionStore.create({ agentId: testAgentId });

      const response = await request(app)
        .get('/api/sessions')
        .query({ agentId: testAgentId });

      expect(response.status).toBe(200);
      expect(response.body.sessions).toHaveLength(2);
    });

    it('returns sessions filtered by status', async () => {
      const app = createTestApp(sessionStore);

      // Create sessions
      const session1 = await sessionStore.create({ agentId: testAgentId });
      await sessionStore.create({ agentId: testAgentId });
      await sessionStore.end(session1.id);

      const response = await request(app)
        .get('/api/sessions')
        .query({ agentId: testAgentId, status: 'active' });

      expect(response.status).toBe(200);
      expect(response.body.sessions).toHaveLength(1);
      expect(response.body.sessions[0].status).toBe('active');
    });

    it('supports pagination', async () => {
      const app = createTestApp(sessionStore);

      // Create 5 sessions
      for (let i = 0; i < 5; i++) {
        await sessionStore.create({ agentId: testAgentId });
      }

      const response = await request(app)
        .get('/api/sessions')
        .query({ agentId: testAgentId, page: 1, pageSize: 2 });

      expect(response.status).toBe(200);
      expect(response.body.sessions).toHaveLength(2);
      expect(response.body.total).toBe(5);
      expect(response.body.page).toBe(1);
      expect(response.body.pageSize).toBe(2);
    });
  });

  describe('GET /api/sessions/:id', () => {
    it('returns session by id', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app).get(`/api/sessions/${session.id}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(session.id);
      expect(response.body.agentId).toBe(testAgentId);
    });

    it('returns 404 for non-existent session', async () => {
      const app = createTestApp(sessionStore);

      const response = await request(app).get(
        '/api/sessions/00000000-0000-0000-0000-000000000000'
      );

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/sessions/:id/messages', () => {
    it('returns empty messages for new session', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app).get(
        `/api/sessions/${session.id}/messages`
      );

      expect(response.status).toBe(200);
      expect(response.body.messages).toEqual([]);
      expect(response.body.total).toBe(0);
    });

    it('returns messages with pagination', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      // Add messages
      for (let i = 0; i < 5; i++) {
        await sessionStore.addMessage(session.id, {
          role: 'user',
          content: `Message ${i}`,
        });
      }

      const response = await request(app)
        .get(`/api/sessions/${session.id}/messages`)
        .query({ limit: 2, offset: 1 });

      expect(response.status).toBe(200);
      expect(response.body.messages).toHaveLength(2);
      expect(response.body.total).toBe(5);
      expect(response.body.messages[0].content).toBe('Message 1');
    });
  });

  describe('POST /api/sessions/:id/messages', () => {
    it('adds message to session', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app)
        .post(`/api/sessions/${session.id}/messages`)
        .send({ role: 'user', content: 'Hello!' });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.role).toBe('user');
      expect(response.body.content).toBe('Hello!');
      expect(response.body.timestamp).toBeDefined();
    });

    it('adds message with metadata', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app)
        .post(`/api/sessions/${session.id}/messages`)
        .send({
          role: 'assistant',
          content: 'Response',
          metadata: { tokens: 42 },
        });

      expect(response.status).toBe(201);
      expect(response.body.metadata).toEqual({ tokens: 42 });
    });

    it('returns 400 for invalid role', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app)
        .post(`/api/sessions/${session.id}/messages`)
        .send({ role: 'invalid', content: 'Hello!' });

      expect(response.status).toBe(400);
    });

    it('returns 400 for empty content', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app)
        .post(`/api/sessions/${session.id}/messages`)
        .send({ role: 'user', content: '' });

      expect(response.status).toBe(400);
    });

    it('returns 400 for ended session', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });
      await sessionStore.end(session.id);

      const response = await request(app)
        .post(`/api/sessions/${session.id}/messages`)
        .send({ role: 'user', content: 'Hello!' });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('ended session');
    });

    it('returns 404 for non-existent session', async () => {
      const app = createTestApp(sessionStore);

      const response = await request(app)
        .post('/api/sessions/00000000-0000-0000-0000-000000000000/messages')
        .send({ role: 'user', content: 'Hello!' });

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/sessions/:id/end', () => {
    it('ends an active session', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });

      const response = await request(app).post(
        `/api/sessions/${session.id}/end`
      );

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ended');
      expect(response.body.endedAt).toBeDefined();
    });

    it('returns 400 for already ended session', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });
      await sessionStore.end(session.id);

      const response = await request(app).post(
        `/api/sessions/${session.id}/end`
      );

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('already ended');
    });

    it('returns 404 for non-existent session', async () => {
      const app = createTestApp(sessionStore);

      const response = await request(app).post(
        '/api/sessions/00000000-0000-0000-0000-000000000000/end'
      );

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/sessions/:id/export', () => {
    it('exports session as markdown', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });
      await sessionStore.addMessage(session.id, {
        role: 'user',
        content: 'Hello',
      });
      await sessionStore.addMessage(session.id, {
        role: 'assistant',
        content: 'Hi there!',
      });

      const response = await request(app).get(
        `/api/sessions/${session.id}/export`
      );

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/markdown');
      expect(response.text).toContain('# Session');
      expect(response.text).toContain('**User**');
      expect(response.text).toContain('Hello');
      expect(response.text).toContain('**Assistant**');
      expect(response.text).toContain('Hi there!');
    });

    it('exports session as JSON', async () => {
      const app = createTestApp(sessionStore);

      const session = await sessionStore.create({ agentId: testAgentId });
      await sessionStore.addMessage(session.id, {
        role: 'user',
        content: 'Hello',
      });

      const response = await request(app)
        .get(`/api/sessions/${session.id}/export`)
        .query({ format: 'json' });

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(session.id);
      expect(response.body.messages).toHaveLength(1);
      expect(response.body.messages[0].content).toBe('Hello');
    });

    it('returns 404 for non-existent session', async () => {
      const app = createTestApp(sessionStore);

      const response = await request(app).get(
        '/api/sessions/00000000-0000-0000-0000-000000000000/export'
      );

      expect(response.status).toBe(404);
    });
  });
});
