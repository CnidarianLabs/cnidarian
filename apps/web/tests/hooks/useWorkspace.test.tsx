/**
 * Workspace Hook Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useWorkspace, useWorkspaces } from '@/hooks/useWorkspace';
import { api } from '@/lib/api';

// Mock the api module
vi.mock('@/lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockApi = vi.mocked(api);

describe('useWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('workspace fetching', () => {
    it('fetches workspace details on mount', async () => {
      const mockWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'test-workspace',
        path: '/workspace/test',
        status: 'active' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspace });

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.workspace).toEqual(mockWorkspace);
      });

      expect(mockApi.get).toHaveBeenCalledWith('/api/workspaces/ws-1');
    });

    it('does not fetch if workspaceId is null', async () => {
      const { result } = renderHook(() => useWorkspace(null));

      // Wait a tick to ensure no async calls were made
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(result.current.workspace).toBeNull();
      expect(mockApi.get).not.toHaveBeenCalled();
    });

    it('handles fetch error', async () => {
      mockApi.get.mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.error).toBe('Network error');
      });

      expect(result.current.workspace).toBeNull();
    });
  });

  describe('getCodeServerUrl', () => {
    it('fetches code-server URL', async () => {
      const mockWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'test-workspace',
        path: '/workspace/test',
        status: 'active' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      const mockUrlResponse = {
        url: 'http://localhost:8080/?folder=/workspace/test&token=abc123',
        expiresIn: 86400,
        workspace: { id: 'ws-1', name: 'test-workspace', path: '/workspace/test' },
      };

      mockApi.get
        .mockResolvedValueOnce({ data: mockWorkspace })
        .mockResolvedValueOnce({ data: mockUrlResponse });

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.workspace).toBeTruthy();
      });

      let url: string | null = null;
      await act(async () => {
        url = await result.current.getCodeServerUrl();
      });

      expect(url).toBe(mockUrlResponse.url);
      expect(result.current.codeServerUrl).toBe(mockUrlResponse.url);
      expect(result.current.urlExpiresAt).toBeTruthy();
    });

    it('handles workspace not ready error', async () => {
      const mockWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'test-workspace',
        path: '/workspace/test',
        status: 'creating' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      mockApi.get
        .mockResolvedValueOnce({ data: mockWorkspace })
        .mockRejectedValueOnce({ response: { status: 400 } });

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.workspace).toBeTruthy();
      });

      await act(async () => {
        await result.current.getCodeServerUrl();
      });

      expect(result.current.error).toBe('Workspace not ready yet');
    });
  });

  describe('listFiles', () => {
    it('lists files in workspace', async () => {
      const mockWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'test-workspace',
        path: '/workspace/test',
        status: 'active' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      const mockFiles = {
        files: [
          { name: 'package.json', path: 'package.json', isDirectory: false, size: 1024, modifiedAt: '2024-01-01T00:00:00Z' },
          { name: 'src', path: 'src', isDirectory: true, size: 0, modifiedAt: '2024-01-01T00:00:00Z' },
        ],
        directory: '.',
        count: 2,
      };

      mockApi.get
        .mockResolvedValueOnce({ data: mockWorkspace })
        .mockResolvedValueOnce({ data: mockFiles });

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.workspace).toBeTruthy();
      });

      let files: any[] = [];
      await act(async () => {
        files = await result.current.listFiles();
      });

      expect(files).toHaveLength(2);
      expect(result.current.files).toHaveLength(2);
      expect(result.current.currentDirectory).toBe('.');
    });

    it('lists files in subdirectory', async () => {
      const mockWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'test-workspace',
        path: '/workspace/test',
        status: 'active' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      const mockFiles = {
        files: [
          { name: 'index.ts', path: 'src/index.ts', isDirectory: false, size: 512, modifiedAt: '2024-01-01T00:00:00Z' },
        ],
        directory: 'src',
        count: 1,
      };

      mockApi.get
        .mockResolvedValueOnce({ data: mockWorkspace })
        .mockResolvedValueOnce({ data: mockFiles });

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.workspace).toBeTruthy();
      });

      await act(async () => {
        await result.current.listFiles('src');
      });

      expect(mockApi.get).toHaveBeenCalledWith('/api/workspaces/ws-1/files?directory=src');
      expect(result.current.currentDirectory).toBe('src');
    });
  });

  describe('deleteWorkspace', () => {
    it('deletes workspace and clears state', async () => {
      const mockWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'test-workspace',
        path: '/workspace/test',
        status: 'active' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspace });
      mockApi.delete.mockResolvedValueOnce({});

      const { result } = renderHook(() => useWorkspace('ws-1'));

      await waitFor(() => {
        expect(result.current.workspace).toBeTruthy();
      });

      let success = false;
      await act(async () => {
        success = await result.current.deleteWorkspace();
      });

      expect(success).toBe(true);
      expect(result.current.workspace).toBeNull();
      expect(mockApi.delete).toHaveBeenCalledWith('/api/workspaces/ws-1');
    });
  });

  describe('isUrlExpired', () => {
    it('returns true when no URL expires at', () => {
      const { result } = renderHook(() => useWorkspace(null));
      expect(result.current.isUrlExpired()).toBe(true);
    });
  });
});

describe('useWorkspaces', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetching workspaces', () => {
    it('fetches workspaces for agent on mount', async () => {
      const mockWorkspaces = {
        workspaces: [
          { id: 'ws-1', agentId: 'agent-1', name: 'workspace-1', path: '/ws1', status: 'active', createdAt: '2024-01-01T00:00:00Z', lastAccessedAt: '2024-01-01T00:00:00Z' },
          { id: 'ws-2', agentId: 'agent-1', name: 'workspace-2', path: '/ws2', status: 'creating', createdAt: '2024-01-01T00:00:00Z', lastAccessedAt: '2024-01-01T00:00:00Z' },
        ],
        count: 2,
      };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspaces });

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.workspaces).toHaveLength(2);
      });

      expect(mockApi.get).toHaveBeenCalledWith('/api/agents/agent-1/workspaces');
    });

    it('handles fetch error', async () => {
      mockApi.get.mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.error).toBe('Network error');
      });

      expect(result.current.workspaces).toHaveLength(0);
    });
  });

  describe('createWorkspace', () => {
    it('creates a new workspace', async () => {
      const mockWorkspaces = { workspaces: [], count: 0 };
      const mockNewWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'new-workspace',
        path: '/workspace/new',
        status: 'creating' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspaces });
      mockApi.post.mockResolvedValueOnce({ data: mockNewWorkspace });

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      let newWorkspace: any = null;
      await act(async () => {
        newWorkspace = await result.current.createWorkspace({ name: 'new-workspace' });
      });

      expect(newWorkspace).toEqual(mockNewWorkspace);
      expect(result.current.workspaces).toContainEqual(mockNewWorkspace);
      expect(mockApi.post).toHaveBeenCalledWith(
        '/api/agents/agent-1/workspaces',
        { name: 'new-workspace' }
      );
    });

    it('creates workspace without name', async () => {
      const mockWorkspaces = { workspaces: [], count: 0 };
      const mockNewWorkspace = {
        id: 'ws-1',
        agentId: 'agent-1',
        name: 'workspace-ws-1',
        path: '/workspace/auto',
        status: 'creating' as const,
        createdAt: '2024-01-01T00:00:00Z',
        lastAccessedAt: '2024-01-01T00:00:00Z',
      };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspaces });
      mockApi.post.mockResolvedValueOnce({ data: mockNewWorkspace });

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      await act(async () => {
        await result.current.createWorkspace();
      });

      expect(mockApi.post).toHaveBeenCalledWith(
        '/api/agents/agent-1/workspaces',
        {}
      );
    });

    it('handles create error', async () => {
      const mockWorkspaces = { workspaces: [], count: 0 };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspaces });
      mockApi.post.mockRejectedValueOnce(new Error('Create failed'));

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      let newWorkspace: any = null;
      await act(async () => {
        newWorkspace = await result.current.createWorkspace({ name: 'test' });
      });

      expect(newWorkspace).toBeNull();
      expect(result.current.error).toBe('Create failed');
    });
  });

  describe('deleteWorkspace', () => {
    it('deletes workspace and removes from list', async () => {
      const mockWorkspaces = {
        workspaces: [
          { id: 'ws-1', agentId: 'agent-1', name: 'workspace-1', path: '/ws1', status: 'active', createdAt: '2024-01-01T00:00:00Z', lastAccessedAt: '2024-01-01T00:00:00Z' },
        ],
        count: 1,
      };

      mockApi.get.mockResolvedValueOnce({ data: mockWorkspaces });
      mockApi.delete.mockResolvedValueOnce({});

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.workspaces).toHaveLength(1);
      });

      let success = false;
      await act(async () => {
        success = await result.current.deleteWorkspace('ws-1');
      });

      expect(success).toBe(true);
      expect(result.current.workspaces).toHaveLength(0);
    });
  });

  describe('refresh', () => {
    it('refetches workspaces', async () => {
      const mockWorkspaces1 = { workspaces: [], count: 0 };
      const mockWorkspaces2 = {
        workspaces: [
          { id: 'ws-1', agentId: 'agent-1', name: 'workspace-1', path: '/ws1', status: 'active', createdAt: '2024-01-01T00:00:00Z', lastAccessedAt: '2024-01-01T00:00:00Z' },
        ],
        count: 1,
      };

      mockApi.get
        .mockResolvedValueOnce({ data: mockWorkspaces1 })
        .mockResolvedValueOnce({ data: mockWorkspaces2 });

      const { result } = renderHook(() => useWorkspaces('agent-1'));

      await waitFor(() => {
        expect(result.current.workspaces).toHaveLength(0);
      });

      await act(async () => {
        await result.current.refresh();
      });

      expect(result.current.workspaces).toHaveLength(1);
      expect(mockApi.get).toHaveBeenCalledTimes(2);
    });
  });
});
