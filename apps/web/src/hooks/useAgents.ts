import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
  UseMutationOptions,
} from '@tanstack/react-query';
import {
  agentsApi,
  queryKeys,
  Agent,
  ListAgentsResponse,
  CreateAgentRequest,
  UpdateAgentRequest,
  ListAgentsOptions,
} from '@/lib/api';

// ============================================================================
// useAgents - List all agents
// ============================================================================

export function useAgents(
  options?: ListAgentsOptions,
  queryOptions?: Omit<
    UseQueryOptions<ListAgentsResponse, Error>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: queryKeys.agents.list(options),
    queryFn: () => agentsApi.list(options),
    ...queryOptions,
  });
}

// ============================================================================
// useAgent - Get single agent by ID
// ============================================================================

export function useAgent(
  id: string,
  queryOptions?: Omit<UseQueryOptions<Agent, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.agents.detail(id),
    queryFn: () => agentsApi.get(id),
    enabled: Boolean(id),
    ...queryOptions,
  });
}

// ============================================================================
// useCreateAgent - Create a new agent
// ============================================================================

export function useCreateAgent(
  options?: UseMutationOptions<Agent, Error, CreateAgentRequest>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateAgentRequest) => agentsApi.create(data),
    onSuccess: () => {
      // Invalidate agents list to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.agents.lists() });
    },
    ...options,
  });
}

// ============================================================================
// useUpdateAgent - Update an existing agent
// ============================================================================

interface UpdateAgentVariables {
  id: string;
  data: UpdateAgentRequest;
}

export function useUpdateAgent(
  options?: UseMutationOptions<Agent, Error, UpdateAgentVariables>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: UpdateAgentVariables) =>
      agentsApi.update(id, data),
    onSuccess: (updatedAgent) => {
      // Update the specific agent in cache
      queryClient.setQueryData(
        queryKeys.agents.detail(updatedAgent.id),
        updatedAgent
      );
      // Invalidate list to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.agents.lists() });
    },
    ...options,
  });
}

// ============================================================================
// useDeleteAgent - Delete an agent
// ============================================================================

export function useDeleteAgent(
  options?: UseMutationOptions<void, Error, string>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => agentsApi.delete(id),
    onSuccess: (_, deletedId) => {
      // Remove from cache
      queryClient.removeQueries({
        queryKey: queryKeys.agents.detail(deletedId),
      });
      // Invalidate list to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.agents.lists() });
    },
    ...options,
  });
}
