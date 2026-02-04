import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { http, HttpResponse } from 'msw';
import { server } from '../setup';
import {
  useSendMessage,
  useMessages,
  useSessions,
} from '@/hooks/useChat';

// Wrapper with QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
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

// Add message handlers to setup
beforeEach(() => {
  server.use(
    // Send message
    http.post('http://localhost:3001/api/agents/:id/message', async ({ request }) => {
      const body = await request.json() as Record<string, unknown>;
      return HttpResponse.json({
        response: `Echo: ${body.text}`,
        sessionId: body.sessionId || 'new-session-id',
        toolsUsed: [],
      });
    }),

    // Get session messages
    http.get('http://localhost:3001/api/sessions/:sessionId/messages', () => {
      return HttpResponse.json({
        messages: [
          {
            id: 'msg-1',
            role: 'user',
            content: 'Hello',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'msg-2',
            role: 'assistant',
            content: 'Hi there!',
            createdAt: new Date().toISOString(),
          },
        ],
        sessionId: 'test-session',
      });
    }),

    // List sessions for agent
    http.get('http://localhost:3001/api/agents/:id/sessions', () => {
      return HttpResponse.json({
        sessions: [
          {
            id: 'session-1',
            agentId: 'agent-1',
            createdAt: new Date().toISOString(),
            messageCount: 5,
          },
        ],
      });
    })
  );
});

describe('useSendMessage', () => {
  it('sends message and returns response', async () => {
    const { result } = renderHook(() => useSendMessage(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        agentId: 'agent-1',
        text: 'Hello, agent!',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.response).toBe('Echo: Hello, agent!');
    expect(result.current.data?.sessionId).toBeDefined();
  });

  it('uses existing session if provided', async () => {
    const { result } = renderHook(() => useSendMessage(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        agentId: 'agent-1',
        text: 'Follow up message',
        sessionId: 'existing-session',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.sessionId).toBe('existing-session');
  });

  it('handles API error', async () => {
    server.use(
      http.post('http://localhost:3001/api/agents/:id/message', () => {
        return HttpResponse.json(
          { error: 'Agent not found' },
          { status: 404 }
        );
      })
    );

    const { result } = renderHook(() => useSendMessage(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        agentId: 'non-existent',
        text: 'Hello',
      });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('includes tools used in response', async () => {
    server.use(
      http.post('http://localhost:3001/api/agents/:id/message', () => {
        return HttpResponse.json({
          response: 'The time is 3:00 PM',
          sessionId: 'session-id',
          toolsUsed: ['get_time'],
        });
      })
    );

    const { result } = renderHook(() => useSendMessage(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        agentId: 'agent-1',
        text: 'What time is it?',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.toolsUsed).toContain('get_time');
  });
});

describe('useMessages', () => {
  it('fetches messages for session', async () => {
    const { result } = renderHook(() => useMessages('test-session'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.messages).toHaveLength(2);
    expect(result.current.data?.messages[0].role).toBe('user');
    expect(result.current.data?.messages[1].role).toBe('assistant');
  });

  it('is disabled when sessionId is empty', async () => {
    const { result } = renderHook(() => useMessages(''), {
      wrapper: createWrapper(),
    });

    expect(result.current.isFetching).toBe(false);
  });
});

describe('useSessions', () => {
  it('fetches sessions for agent', async () => {
    const { result } = renderHook(() => useSessions('agent-1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.sessions).toHaveLength(1);
    expect(result.current.data?.sessions[0].id).toBe('session-1');
  });

  it('is disabled when agentId is empty', async () => {
    const { result } = renderHook(() => useSessions(''), {
      wrapper: createWrapper(),
    });

    expect(result.current.isFetching).toBe(false);
  });
});
