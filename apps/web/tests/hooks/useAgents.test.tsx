import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import {
  useAgents,
  useAgent,
  useCreateAgent,
  useUpdateAgent,
  useDeleteAgent,
} from '@/hooks/useAgents';

// Wrapper with QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

describe('useAgents', () => {
  it('fetches agents list', async () => {
    server.use(
      http.get('http://localhost:3001/api/agents', () => {
        return HttpResponse.json({
          agents: [
            {
              id: 'agent-1',
              name: 'Test Agent',
              persona: 'ARCHITECT',
              model: 'qwen2.5:72b',
              status: 'idle',
              tools: [],
              systemPrompt: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          total: 1,
          page: 1,
          pageSize: 20,
        });
      })
    );

    const { result } = renderHook(() => useAgents(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.agents).toHaveLength(1);
    expect(result.current.data?.agents[0].name).toBe('Test Agent');
  });

  it('returns empty list when no agents', async () => {
    const { result } = renderHook(() => useAgents(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.agents).toHaveLength(0);
    expect(result.current.data?.total).toBe(0);
  });

  it('handles error when fetch fails', async () => {
    server.use(
      http.get('http://localhost:3001/api/agents', () => {
        return HttpResponse.json(
          { error: 'Internal Server Error' },
          { status: 500 }
        );
      })
    );

    const { result } = renderHook(() => useAgents(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeDefined();
  });
});

describe('useAgent', () => {
  it('fetches single agent by ID', async () => {
    const { result } = renderHook(() => useAgent('agent-1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.id).toBe('agent-1');
    expect(result.current.data?.name).toBe('Test Agent');
  });

  it('returns 404 for non-existent agent', async () => {
    server.use(
      http.get('http://localhost:3001/api/agents/:id', () => {
        return HttpResponse.json(
          { error: 'Agent not found' },
          { status: 404 }
        );
      })
    );

    const { result } = renderHook(() => useAgent('non-existent'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('is disabled when ID is empty', async () => {
    const { result } = renderHook(() => useAgent(''), {
      wrapper: createWrapper(),
    });

    // Should not fetch when ID is empty
    expect(result.current.isFetching).toBe(false);
  });
});

describe('useCreateAgent', () => {
  it('creates a new agent', async () => {
    const { result } = renderHook(() => useCreateAgent(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({
      name: 'New Agent',
      persona: 'HERALD',
      model: 'qwen2.5:72b',
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.name).toBe('New Agent');
    expect(result.current.data?.id).toBe('new-agent-id');
  });

  it('handles validation error', async () => {
    server.use(
      http.post('http://localhost:3001/api/agents', () => {
        return HttpResponse.json(
          { error: 'Validation failed', message: 'Name is required' },
          { status: 400 }
        );
      })
    );

    const { result } = renderHook(() => useCreateAgent(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ name: '' });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useUpdateAgent', () => {
  it('updates an existing agent', async () => {
    const { result } = renderHook(() => useUpdateAgent(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({
      id: 'agent-1',
      data: { name: 'Updated Agent' },
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.name).toBe('Updated Agent');
  });

  it('handles not found error', async () => {
    server.use(
      http.patch('http://localhost:3001/api/agents/:id', () => {
        return HttpResponse.json(
          { error: 'Agent not found' },
          { status: 404 }
        );
      })
    );

    const { result } = renderHook(() => useUpdateAgent(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({
      id: 'non-existent',
      data: { name: 'Updated' },
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useDeleteAgent', () => {
  it('deletes an agent', async () => {
    const { result } = renderHook(() => useDeleteAgent(), {
      wrapper: createWrapper(),
    });

    result.current.mutate('agent-1');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('handles not found error', async () => {
    server.use(
      http.delete('http://localhost:3001/api/agents/:id', () => {
        return HttpResponse.json(
          { error: 'Agent not found' },
          { status: 404 }
        );
      })
    );

    const { result } = renderHook(() => useDeleteAgent(), {
      wrapper: createWrapper(),
    });

    result.current.mutate('non-existent');

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
