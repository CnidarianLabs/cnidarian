import { describe, it, expect } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import { api, agentsApi } from '@/lib/api';

describe('API Client', () => {
  describe('base configuration', () => {
    it('has correct base URL', () => {
      expect(api.defaults.baseURL).toBe('http://localhost:3001');
    });

    it('sets JSON content type', () => {
      expect(api.defaults.headers['Content-Type']).toBe('application/json');
    });
  });
});

describe('Agents API', () => {
  describe('list', () => {
    it('fetches agents list', async () => {
      server.use(
        http.get('http://localhost:3001/api/agents', () => {
          return HttpResponse.json({
            agents: [{ id: '1', name: 'Test' }],
            total: 1,
            page: 1,
            pageSize: 20,
          });
        })
      );

      const result = await agentsApi.list();

      expect(result.agents).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('supports pagination', async () => {
      server.use(
        http.get('http://localhost:3001/api/agents', ({ request }) => {
          const url = new URL(request.url);
          const page = url.searchParams.get('page');
          const pageSize = url.searchParams.get('pageSize');

          return HttpResponse.json({
            agents: [],
            total: 50,
            page: Number(page) || 1,
            pageSize: Number(pageSize) || 20,
          });
        })
      );

      const result = await agentsApi.list({ page: 2, pageSize: 10 });

      expect(result.page).toBe(2);
      expect(result.pageSize).toBe(10);
    });
  });

  describe('get', () => {
    it('fetches single agent', async () => {
      const result = await agentsApi.get('agent-1');

      expect(result.id).toBe('agent-1');
      expect(result.name).toBe('Test Agent');
    });

    it('throws on 404', async () => {
      server.use(
        http.get('http://localhost:3001/api/agents/:id', () => {
          return HttpResponse.json(
            { error: 'Not found' },
            { status: 404 }
          );
        })
      );

      await expect(agentsApi.get('non-existent')).rejects.toThrow();
    });
  });

  describe('create', () => {
    it('creates new agent', async () => {
      const result = await agentsApi.create({
        name: 'New Agent',
        persona: 'ARCHITECT',
      });

      expect(result.id).toBe('new-agent-id');
      expect(result.name).toBe('New Agent');
    });

    it('throws on validation error', async () => {
      server.use(
        http.post('http://localhost:3001/api/agents', () => {
          return HttpResponse.json(
            { error: 'Validation failed' },
            { status: 400 }
          );
        })
      );

      await expect(agentsApi.create({ name: '' })).rejects.toThrow();
    });
  });

  describe('update', () => {
    it('updates existing agent', async () => {
      const result = await agentsApi.update('agent-1', {
        name: 'Updated Name',
      });

      expect(result.name).toBe('Updated Name');
    });
  });

  describe('delete', () => {
    it('deletes agent', async () => {
      await expect(agentsApi.delete('agent-1')).resolves.not.toThrow();
    });

    it('throws on 404', async () => {
      server.use(
        http.delete('http://localhost:3001/api/agents/:id', () => {
          return HttpResponse.json(
            { error: 'Not found' },
            { status: 404 }
          );
        })
      );

      await expect(agentsApi.delete('non-existent')).rejects.toThrow();
    });
  });
});
