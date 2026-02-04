/**
 * useMyAgents - Hook for reading agents owned by an address
 */
import { useReadContract, useAccount } from 'wagmi';
import { useAgentRegistry, type UseAgentRegistryConfig } from './useAgentRegistry.js';

/**
 * Hook to read all agent IDs owned by an address
 *
 * @param ownerAddress - The address to query (optional, defaults to connected wallet)
 * @param config - Optional contract configuration
 *
 * @example
 * ```tsx
 * // Use connected wallet
 * const { agents, isLoading } = useMyAgents();
 *
 * // Use specific address
 * const { agents } = useMyAgents('0x123...');
 *
 * return (
 *   <ul>
 *     {agents?.map((id) => (
 *       <li key={id.toString()}>Agent #{id.toString()}</li>
 *     ))}
 *   </ul>
 * );
 * ```
 */
export function useMyAgents(
  ownerAddress?: `0x${string}`,
  config?: UseAgentRegistryConfig
) {
  const { address, abi } = useAgentRegistry(config);
  const { address: connectedAddress } = useAccount();

  // Use provided address or fall back to connected wallet
  const queryAddress = ownerAddress || connectedAddress;

  const { data, isLoading, error, refetch } = useReadContract({
    address,
    abi,
    functionName: 'getOwnerAgents',
    args: queryAddress ? [queryAddress] : undefined,
    query: { enabled: !!queryAddress },
  });

  return {
    /** Array of agent IDs owned by the address */
    agents: data as readonly bigint[] | undefined,
    /** Whether the query is loading */
    isLoading,
    /** Error if the query failed */
    error,
    /** Refetch the data */
    refetch,
    /** The address being queried */
    ownerAddress: queryAddress,
    /** Whether the query has an address to query */
    hasAddress: !!queryAddress,
  };
}

/**
 * Hook to check if connected wallet owns any agents
 *
 * @example
 * ```tsx
 * const { hasAgents, agentCount, isLoading } = useHasAgents();
 *
 * if (isLoading) return <Spinner />;
 * if (!hasAgents) return <CreateAgentCTA />;
 * return <AgentList />;
 * ```
 */
export function useHasAgents(config?: UseAgentRegistryConfig) {
  const { agents, isLoading, error } = useMyAgents(undefined, config);

  return {
    /** Whether the user owns any agents */
    hasAgents: agents && agents.length > 0,
    /** Number of agents owned */
    agentCount: agents?.length ?? 0,
    /** Agent IDs */
    agents,
    /** Loading state */
    isLoading,
    /** Error if any */
    error,
  };
}
