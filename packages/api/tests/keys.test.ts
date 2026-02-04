import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/server.js';
import type { Express } from 'express';
import type { KeyStore } from '../src/types.js';
import { createInMemoryKeyStore } from '../src/stores/keys.js';

describe('Key Management API', () => {
  let app: Express;
  let keyStore: KeyStore;

  beforeEach(() => {
    keyStore = createInMemoryKeyStore();
    app = createApp({ keyStore });
  });

  describe('POST /api/keys', () => {
    it('creates a new API key', async () => {
      const response = await request(app)
        .post('/api/keys')
        .send({
          provider: 'openai',
          key: 'sk-test1234567890abcdef',
          name: 'My OpenAI Key',
        });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.provider).toBe('openai');
      expect(response.body.name).toBe('My OpenAI Key');
      expect(response.body.hint).toBe('cdef'); // Last 4 chars
      expect(response.body.key).toBeUndefined(); // Never return full key
    });

    it('rejects empty key', async () => {
      const response = await request(app)
        .post('/api/keys')
        .send({
          provider: 'openai',
          key: '',
        });

      expect(response.status).toBe(400);
    });

    it('rejects invalid provider', async () => {
      const response = await request(app)
        .post('/api/keys')
        .send({
          provider: 'invalid-provider',
          key: 'sk-test1234567890',
        });

      expect(response.status).toBe(400);
    });

    it('accepts all valid providers', async () => {
      const providers = ['openai', 'anthropic', 'ollama', 'replicate'];

      for (const provider of providers) {
        const response = await request(app)
          .post('/api/keys')
          .send({
            provider,
            key: `test-key-${provider}`,
          });

        expect(response.status).toBe(201);
        expect(response.body.provider).toBe(provider);
      }
    });
  });

  describe('GET /api/keys', () => {
    it('returns empty list when no keys', async () => {
      const response = await request(app).get('/api/keys');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('returns keys with masked values', async () => {
      // Create two keys
      await request(app)
        .post('/api/keys')
        .send({ provider: 'openai', key: 'sk-test1234' });
      await request(app)
        .post('/api/keys')
        .send({ provider: 'anthropic', key: 'sk-ant-5678' });

      const response = await request(app).get('/api/keys');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].key).toBeUndefined();
      expect(response.body[0].hint).toBeDefined();
      expect(response.body[1].key).toBeUndefined();
      expect(response.body[1].hint).toBeDefined();
    });
  });

  describe('GET /api/keys/:id', () => {
    it('returns single key', async () => {
      const createResponse = await request(app)
        .post('/api/keys')
        .send({ provider: 'openai', key: 'sk-test1234' });

      const response = await request(app)
        .get(`/api/keys/${createResponse.body.id}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(createResponse.body.id);
      expect(response.body.key).toBeUndefined();
    });

    it('returns 404 for unknown key', async () => {
      const response = await request(app)
        .get('/api/keys/unknown-id');

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/keys/:id', () => {
    it('deletes a key', async () => {
      const createResponse = await request(app)
        .post('/api/keys')
        .send({ provider: 'openai', key: 'sk-test1234' });

      const deleteResponse = await request(app)
        .delete(`/api/keys/${createResponse.body.id}`);

      expect(deleteResponse.status).toBe(204);

      // Verify it's gone
      const getResponse = await request(app)
        .get(`/api/keys/${createResponse.body.id}`);
      expect(getResponse.status).toBe(404);
    });

    it('returns 404 for unknown key', async () => {
      const response = await request(app)
        .delete('/api/keys/unknown-id');

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/keys/:id/test', () => {
    it('tests valid key format', async () => {
      const createResponse = await request(app)
        .post('/api/keys')
        .send({ provider: 'openai', key: 'sk-test1234567890' });

      const response = await request(app)
        .post(`/api/keys/${createResponse.body.id}/test`);

      expect(response.status).toBe(200);
      expect(response.body.valid).toBeDefined();
    });

    it('returns 404 for unknown key', async () => {
      const response = await request(app)
        .post('/api/keys/unknown-id/test');

      expect(response.status).toBe(404);
    });
  });
});

describe('Key Encryption', () => {
  it('never stores plaintext key', async () => {
    const keyStore = createInMemoryKeyStore();
    const app = createApp({ keyStore });

    await request(app)
      .post('/api/keys')
      .send({ provider: 'openai', key: 'sk-plaintext-secret-key' });

    // Check internal storage doesn't contain plaintext
    const keys = await keyStore.findAll();
    expect(keys[0].keyEncrypted).toBeDefined();
    expect(keys[0].keyEncrypted).not.toContain('sk-plaintext-secret-key');
  });
});
