import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions,
} from '@tanstack/react-query';
import {
  messagesApi,
  queryKeys,
  SendMessageRequest,
  SendMessageResponse,
  MessagesResponse,
  SessionsResponse,
} from '@/lib/api';

// ============================================================================
// useSendMessage - Send a message to an agent
// ============================================================================

export function useSendMessage(
  options?: UseMutationOptions<SendMessageResponse, Error, SendMessageRequest>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: SendMessageRequest) => messagesApi.send(request),
    onSuccess: (data, variables) => {
      // Invalidate messages for this session
      if (data.sessionId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.messages.bySession(data.sessionId),
        });
      }
      // Invalidate sessions list for this agent
      queryClient.invalidateQueries({
        queryKey: queryKeys.sessions.byAgent(variables.agentId),
      });
    },
    ...options,
  });
}

// ============================================================================
// useMessages - Get messages for a session
// ============================================================================

export function useMessages(
  sessionId: string,
  options?: Omit<
    UseQueryOptions<MessagesResponse, Error>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: queryKeys.messages.bySession(sessionId),
    queryFn: () => messagesApi.getMessages(sessionId),
    enabled: Boolean(sessionId),
    ...options,
  });
}

// ============================================================================
// useSessions - Get sessions for an agent
// ============================================================================

export function useSessions(
  agentId: string,
  options?: Omit<
    UseQueryOptions<SessionsResponse, Error>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: queryKeys.sessions.byAgent(agentId),
    queryFn: () => messagesApi.getSessions(agentId),
    enabled: Boolean(agentId),
    ...options,
  });
}
