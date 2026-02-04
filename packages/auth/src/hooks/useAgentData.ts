/**
 * useAgentData - Hook for reading agent data from the registry
 */
import { useReadContract } from 'wagmi';
import { useAgentRegistry, type UseAgentRegistryConfig } from './useAgentRegistry.js';

/**
 * Agent data structure returned by the contract
 */
export interface Agent {
  name: string;
  owner: `0x${string}`;
  metadataUri: string;
  createdAt: bigint;
  active: boolean;
}

/**
 * Verification data structure returned by the contract
 */
export interface Verification {
  platform: string;
  handle: string;
  proofHash: `0x${string}`;
  verifiedAt: bigint;
}

/**
 * Hook to read agent data by ID
 *
 * @example
 * ```tsx
 * const { agent, isLoading, error } = useAgentData(1n);
 *
 * if (isLoading) return <p>Loading...</p>;
 * if (error) return <p>Error: {error.message}</p>;
 *
 * return (
 *   <div>
 *     <h1>{agent?.name}</h1>
 *     <p>Owner: {agent?.owner}</p>
 *     <p>Active: {agent?.active ? 'Yes' : 'No'}</p>
 *   </div>
 * );
 * ```
 */
export function useAgentData(agentId: bigint | undefined, config?: UseAgentRegistryConfig) {
  const { address, abi } = useAgentRegistry(config);

  const { data, isLoading, error, refetch } = useReadContract({
    address,
    abi,
    functionName: 'getAgent',
    args: agentId !== undefined ? [agentId] : undefined,
    query: { enabled: agentId !== undefined },
  });

  // Transform tuple to typed object
  const agent: Agent | undefined = data
    ? {
        name: data.name,
        owner: data.owner,
        metadataUri: data.metadataUri,
        createdAt: data.createdAt,
        active: data.active,
      }
    : undefined;

  return {
    agent,
    isLoading,
    error,
    refetch,
  };
}

/**
 * Hook to read all verifications for an agent
 *
 * @example
 * ```tsx
 * const { verifications, isLoading } = useAgentVerifications(1n);
 *
 * return (
 *   <ul>
 *     {verifications?.map((v, i) => (
 *       <li key={i}>{v.platform}: {v.handle}</li>
 *     ))}
 *   </ul>
 * );
 * ```
 */
export function useAgentVerifications(
  agentId: bigint | undefined,
  config?: UseAgentRegistryConfig
) {
  const { address, abi } = useAgentRegistry(config);

  const { data, isLoading, error, refetch } = useReadContract({
    address,
    abi,
    functionName: 'getVerifications',
    args: agentId !== undefined ? [agentId] : undefined,
    query: { enabled: agentId !== undefined },
  });

  // Transform array of tuples to typed array
  const verifications: Verification[] | undefined = data?.map((v) => ({
    platform: v.platform,
    handle: v.handle,
    proofHash: v.proofHash,
    verifiedAt: v.verifiedAt,
  }));

  return {
    verifications,
    isLoading,
    error,
    refetch,
  };
}

/**
 * Hook to read verification count for an agent
 */
export function useVerificationCount(
  agentId: bigint | undefined,
  config?: UseAgentRegistryConfig
) {
  const { address, abi } = useAgentRegistry(config);

  return useReadContract({
    address,
    abi,
    functionName: 'getVerificationCount',
    args: agentId !== undefined ? [agentId] : undefined,
    query: { enabled: agentId !== undefined },
  });
}
