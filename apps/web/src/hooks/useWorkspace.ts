'use client';

import { useState, useCallback, useEffect } from 'react';
import { api } from '@/lib/api';

// ============================================================================
// Types
// ============================================================================

export interface Workspace {
  id: string;
  agentId: string;
  name: string;
  path: string;
  status: 'creating' | 'active' | 'stopped' | 'error';
  createdAt: string;
  lastAccessedAt: string;
  metadata?: Record<string, unknown>;
}

export interface WorkspaceFile {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: string;
}

export interface WorkspaceUrlResponse {
  url: string;
  expiresIn: number;
  workspace: {
    id: string;
    name: string;
    path: string;
  };
}

export interface CreateWorkspaceRequest {
  name?: string;
  template?: string;
  gitUrl?: string;
}

export interface ListFilesResponse {
  files: WorkspaceFile[];
  directory: string;
  count: number;
}

export interface WorkspaceListResponse {
  workspaces: Workspace[];
  count: number;
}

// ============================================================================
// Single Workspace Hook
// ============================================================================

export function useWorkspace(workspaceId: string | null) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [codeServerUrl, setCodeServerUrl] = useState<string | null>(null);
  const [urlExpiresAt, setUrlExpiresAt] = useState<Date | null>(null);
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [currentDirectory, setCurrentDirectory] = useState('.');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch workspace details
  const fetchWorkspace = useCallback(async () => {
    if (!workspaceId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get<Workspace>(`/api/workspaces/${workspaceId}`);
      setWorkspace(response.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch workspace';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  // Get code-server URL
  const getCodeServerUrl = useCallback(async () => {
    if (!workspaceId) return null;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get<WorkspaceUrlResponse>(
        `/api/workspaces/${workspaceId}/url`
      );

      setCodeServerUrl(response.data.url);
      setUrlExpiresAt(new Date(Date.now() + response.data.expiresIn * 1000));

      return response.data.url;
    } catch (err) {
      if ((err as any)?.response?.status === 400) {
        setError('Workspace not ready yet');
      } else {
        const message = err instanceof Error ? err.message : 'Failed to get workspace URL';
        setError(message);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  // List files in workspace
  const listFiles = useCallback(
    async (directory?: string) => {
      if (!workspaceId) return [];

      setLoading(true);
      setError(null);

      try {
        const params = directory ? `?directory=${encodeURIComponent(directory)}` : '';
        const response = await api.get<ListFilesResponse>(
          `/api/workspaces/${workspaceId}/files${params}`
        );

        setFiles(response.data.files);
        setCurrentDirectory(response.data.directory);

        return response.data.files;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to list files';
        setError(message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [workspaceId]
  );

  // Navigate to directory
  const navigateToDirectory = useCallback(
    async (directory: string) => {
      await listFiles(directory);
    },
    [listFiles]
  );

  // Delete workspace
  const deleteWorkspace = useCallback(async () => {
    if (!workspaceId) return false;

    setLoading(true);
    setError(null);

    try {
      await api.delete(`/api/workspaces/${workspaceId}`);
      setWorkspace(null);
      setCodeServerUrl(null);
      setFiles([]);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete workspace';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  // Check if URL is expired
  const isUrlExpired = useCallback(() => {
    if (!urlExpiresAt) return true;
    return new Date() >= urlExpiresAt;
  }, [urlExpiresAt]);

  // Refresh URL if expired
  const refreshUrlIfNeeded = useCallback(async () => {
    if (isUrlExpired()) {
      return await getCodeServerUrl();
    }
    return codeServerUrl;
  }, [isUrlExpired, getCodeServerUrl, codeServerUrl]);

  // Initialize on mount
  useEffect(() => {
    if (workspaceId) {
      fetchWorkspace();
    }
  }, [workspaceId, fetchWorkspace]);

  return {
    workspace,
    codeServerUrl,
    urlExpiresAt,
    files,
    currentDirectory,
    loading,
    error,
    fetchWorkspace,
    getCodeServerUrl,
    listFiles,
    navigateToDirectory,
    deleteWorkspace,
    isUrlExpired,
    refreshUrlIfNeeded,
  };
}

// ============================================================================
// Workspaces List Hook
// ============================================================================

export function useWorkspaces(agentId: string) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch workspaces for agent
  const fetchWorkspaces = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<WorkspaceListResponse>(
        `/api/agents/${agentId}/workspaces`
      );
      setWorkspaces(response.data.workspaces);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch workspaces';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [agentId]);

  // Create a new workspace
  const createWorkspace = useCallback(
    async (options?: CreateWorkspaceRequest) => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.post<Workspace>(
          `/api/agents/${agentId}/workspaces`,
          options || {}
        );

        const newWorkspace = response.data;
        setWorkspaces((prev) => [...prev, newWorkspace]);

        return newWorkspace;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to create workspace';
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [agentId]
  );

  // Delete a workspace
  const deleteWorkspace = useCallback(
    async (workspaceId: string) => {
      setLoading(true);
      setError(null);

      try {
        await api.delete(`/api/workspaces/${workspaceId}`);
        setWorkspaces((prev) => prev.filter((ws) => ws.id !== workspaceId));
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to delete workspace';
        setError(message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Initialize on mount
  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  return {
    workspaces,
    loading,
    error,
    refresh: fetchWorkspaces,
    createWorkspace,
    deleteWorkspace,
  };
}

export default useWorkspace;
