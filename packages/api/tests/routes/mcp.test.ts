/**
 * Tests for MCP Server Management API Routes
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/server.js';
import { clearMCPServers } from '../../src/routes/mcp.js';

describe('MCP API Routes', () => {
  const app = createApp();

  beforeEach(() => {
    clearMCPServers();
  });

  afterEach(() => {
    clearMCPServers();
  });

  describe('GET /api/mcp/servers', () => {
    it('returns empty array when no servers configured', async () => {
      const response = await request(app)
        .get('/api/mcp/servers')
        .expect(200);

      expect(response.body).toEqual({ servers: [] });
    });

    it('returns configured servers', async () => {
      // Add a server first
      await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'test-server',
          command: 'npx',
          args: ['-y', '@example/mcp-server'],
        });

      const response = await request(app)
        .get('/api/mcp/servers')
        .expect(200);

      expect(response.body.servers).toHaveLength(1);
      expect(response.body.servers[0].name).toBe('test-server');
    });
  });

  describe('GET /api/mcp/servers/:name', () => {
    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .get('/api/mcp/servers/non-existent')
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });

    it('returns server details', async () => {
      // Add server first
      await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'test-server',
          command: 'node',
          args: ['server.js'],
          env: { DEBUG: 'true' },
        });

      const response = await request(app)
        .get('/api/mcp/servers/test-server')
        .expect(200);

      expect(response.body.server.name).toBe('test-server');
      expect(response.body.server.command).toBe('node');
      expect(response.body.server.args).toEqual(['server.js']);
      expect(response.body.server.env).toEqual({ DEBUG: 'true' });
      expect(response.body.server.status).toBe('disconnected');
    });
  });

  describe('POST /api/mcp/servers', () => {
    it('creates a new server configuration', async () => {
      const response = await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'memory-bank',
          command: 'npx',
          args: ['-y', '@anthropic/memory-bank-mcp'],
          env: { MEMORY_BANK_PATH: './memory' },
          autoConnect: true,
        })
        .expect(201);

      expect(response.body.server.name).toBe('memory-bank');
      expect(response.body.server.command).toBe('npx');
      expect(response.body.server.args).toEqual(['-y', '@anthropic/memory-bank-mcp']);
      expect(response.body.server.env).toEqual({ MEMORY_BANK_PATH: './memory' });
      expect(response.body.server.autoConnect).toBe(true);
      expect(response.body.server.status).toBe('disconnected');
      expect(response.body.server.toolCount).toBe(0);
      expect(response.body.server.lastUpdated).toBeDefined();
    });

    it('returns 400 for invalid configuration', async () => {
      const response = await request(app)
        .post('/api/mcp/servers')
        .send({
          name: '', // Empty name
          command: 'npx',
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid server configuration');
      expect(response.body.details).toBeDefined();
    });

    it('returns 400 when command is missing', async () => {
      const response = await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'test-server',
          // Missing command
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid server configuration');
    });

    it('returns 409 for duplicate server name', async () => {
      // Create first server
      await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'duplicate-server',
          command: 'node',
        });

      // Try to create duplicate
      const response = await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'duplicate-server',
          command: 'npm',
        })
        .expect(409);

      expect(response.body.error).toBe('Server with this name already exists');
    });

    it('uses default values for optional fields', async () => {
      const response = await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'minimal-server',
          command: 'node',
        })
        .expect(201);

      expect(response.body.server.args).toEqual([]);
      expect(response.body.server.env).toEqual({});
      expect(response.body.server.autoConnect).toBe(false);
    });
  });

  describe('PUT /api/mcp/servers/:name', () => {
    it('updates existing server configuration', async () => {
      // Create server
      await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'update-test',
          command: 'node',
          args: ['old.js'],
        });

      // Update it
      const response = await request(app)
        .put('/api/mcp/servers/update-test')
        .send({
          name: 'update-test',
          command: 'node',
          args: ['new.js'],
          env: { NEW: 'env' },
        })
        .expect(200);

      expect(response.body.server.args).toEqual(['new.js']);
      expect(response.body.server.env).toEqual({ NEW: 'env' });
    });

    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .put('/api/mcp/servers/non-existent')
        .send({
          name: 'non-existent',
          command: 'node',
        })
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });

    it('returns 400 for invalid configuration', async () => {
      // Create server
      await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'invalid-update',
          command: 'node',
        });

      const response = await request(app)
        .put('/api/mcp/servers/invalid-update')
        .send({
          name: '',
          command: 'node',
        })
        .expect(400);

      expect(response.body.error).toBe('Invalid server configuration');
    });

    it('allows renaming server', async () => {
      // Create server
      await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'old-name',
          command: 'node',
        });

      // Rename it
      const response = await request(app)
        .put('/api/mcp/servers/old-name')
        .send({
          name: 'new-name',
          command: 'node',
        })
        .expect(200);

      expect(response.body.server.name).toBe('new-name');

      // Old name should not exist
      await request(app)
        .get('/api/mcp/servers/old-name')
        .expect(404);

      // New name should exist
      await request(app)
        .get('/api/mcp/servers/new-name')
        .expect(200);
    });

    it('returns 409 when renaming to existing name', async () => {
      // Create two servers
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'server-a', command: 'node' });
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'server-b', command: 'node' });

      // Try to rename server-a to server-b
      const response = await request(app)
        .put('/api/mcp/servers/server-a')
        .send({
          name: 'server-b',
          command: 'node',
        })
        .expect(409);

      expect(response.body.error).toBe('Server with this name already exists');
    });
  });

  describe('DELETE /api/mcp/servers/:name', () => {
    it('deletes existing server', async () => {
      // Create server
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'delete-me', command: 'node' });

      // Delete it
      await request(app)
        .delete('/api/mcp/servers/delete-me')
        .expect(204);

      // Verify it's gone
      await request(app)
        .get('/api/mcp/servers/delete-me')
        .expect(404);
    });

    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .delete('/api/mcp/servers/non-existent')
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });
  });

  describe('POST /api/mcp/servers/:name/connect', () => {
    it('initiates connection to server', async () => {
      // Create server
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'connect-test', command: 'node' });

      const response = await request(app)
        .post('/api/mcp/servers/connect-test/connect')
        .expect(200);

      expect(response.body.message).toBe('Connection initiated');
      expect(response.body.server.status).toBe('connecting');
    });

    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .post('/api/mcp/servers/non-existent/connect')
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });
  });

  describe('POST /api/mcp/servers/:name/disconnect', () => {
    it('disconnects from server', async () => {
      // Create and "connect" server
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'disconnect-test', command: 'node' });
      await request(app)
        .post('/api/mcp/servers/disconnect-test/connect');

      const response = await request(app)
        .post('/api/mcp/servers/disconnect-test/disconnect')
        .expect(200);

      expect(response.body.message).toBe('Disconnected');
      expect(response.body.server.status).toBe('disconnected');
      expect(response.body.server.toolCount).toBe(0);
    });

    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .post('/api/mcp/servers/non-existent/disconnect')
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });
  });

  describe('GET /api/mcp/servers/:name/tools', () => {
    it('returns empty array when server not connected', async () => {
      // Create server (not connected)
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'tools-test', command: 'node' });

      const response = await request(app)
        .get('/api/mcp/servers/tools-test/tools')
        .expect(200);

      expect(response.body.tools).toEqual([]);
    });

    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .get('/api/mcp/servers/non-existent/tools')
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });
  });

  describe('GET /api/mcp/servers/:name/resources', () => {
    it('returns empty array when server not connected', async () => {
      // Create server (not connected)
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'resources-test', command: 'node' });

      const response = await request(app)
        .get('/api/mcp/servers/resources-test/resources')
        .expect(200);

      expect(response.body.resources).toEqual([]);
    });

    it('returns 404 for non-existent server', async () => {
      const response = await request(app)
        .get('/api/mcp/servers/non-existent/resources')
        .expect(404);

      expect(response.body.error).toBe('Server not found');
    });
  });

  describe('Integration scenarios', () => {
    it('handles full server lifecycle', async () => {
      // 1. Create server
      const createRes = await request(app)
        .post('/api/mcp/servers')
        .send({
          name: 'lifecycle-test',
          command: 'npx',
          args: ['-y', '@anthropic/memory-bank-mcp'],
          env: { MEMORY_BANK_PATH: './test-memory' },
        })
        .expect(201);

      expect(createRes.body.server.status).toBe('disconnected');

      // 2. Connect
      const connectRes = await request(app)
        .post('/api/mcp/servers/lifecycle-test/connect')
        .expect(200);

      expect(connectRes.body.server.status).toBe('connecting');

      // 3. Check tools (empty while connecting)
      const toolsRes = await request(app)
        .get('/api/mcp/servers/lifecycle-test/tools')
        .expect(200);

      // Tools might be empty while connecting
      expect(toolsRes.body.tools).toBeDefined();

      // 4. Disconnect
      const disconnectRes = await request(app)
        .post('/api/mcp/servers/lifecycle-test/disconnect')
        .expect(200);

      expect(disconnectRes.body.server.status).toBe('disconnected');

      // 5. Delete
      await request(app)
        .delete('/api/mcp/servers/lifecycle-test')
        .expect(204);

      // 6. Verify deletion
      await request(app)
        .get('/api/mcp/servers/lifecycle-test')
        .expect(404);
    });

    it('handles multiple servers', async () => {
      // Create multiple servers
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'server-1', command: 'node' });
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'server-2', command: 'npm' });
      await request(app)
        .post('/api/mcp/servers')
        .send({ name: 'server-3', command: 'npx' });

      // List all
      const response = await request(app)
        .get('/api/mcp/servers')
        .expect(200);

      expect(response.body.servers).toHaveLength(3);

      // Delete one
      await request(app)
        .delete('/api/mcp/servers/server-2')
        .expect(204);

      // List again
      const afterDelete = await request(app)
        .get('/api/mcp/servers')
        .expect(200);

      expect(afterDelete.body.servers).toHaveLength(2);
      expect(afterDelete.body.servers.map((s: any) => s.name)).toEqual([
        'server-1',
        'server-3',
      ]);
    });
  });
});
