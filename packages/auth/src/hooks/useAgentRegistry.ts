/**
 * useAgentRegistry - Base hook for AgentRegistry contract access
 */
import { useReadContract } from 'wagmi';
import { AgentRegistryABI } from '../abi/AgentRegistry.js';

// Contract address - set via environment variable
const REGISTRY_ADDRESS = (process.env.NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS ||
  '0x0000000000000000000000000000000000000000') as `0x${string}`;

export interface UseAgentRegistryConfig {
  address?: `0x${string}`;
}

/**
 * Hook to get the AgentRegistry contract configuration
 */
export function useAgentRegistry(config?: UseAgentRegistryConfig) {
  const address = config?.address || REGISTRY_ADDRESS;

  return {
    address,
    abi: AgentRegistryABI,
    isConfigured: address !== '0x0000000000000000000000000000000000000000',
  };
}

/**
 * Hook to get the next agent ID that will be assigned
 */
export function useNextAgentId(config?: UseAgentRegistryConfig) {
  const { address, abi } = useAgentRegistry(config);

  return useReadContract({
    address,
    abi,
    functionName: 'getNextAgentId',
  });
}

/**
 * Hook to check if an agent exists
 */
export function useAgentExists(agentId: bigint | undefined, config?: UseAgentRegistryConfig) {
  const { address, abi } = useAgentRegistry(config);

  return useReadContract({
    address,
    abi,
    functionName: 'agentExists',
    args: agentId !== undefined ? [agentId] : undefined,
    query: { enabled: agentId !== undefined },
  });
}

/**
 * Hook to check if an agent is active
 */
export function useIsAgentActive(agentId: bigint | undefined, config?: UseAgentRegistryConfig) {
  const { address, abi } = useAgentRegistry(config);

  return useReadContract({
    address,
    abi,
    functionName: 'isAgentActive',
    args: agentId !== undefined ? [agentId] : undefined,
    query: { enabled: agentId !== undefined },
  });
}

export { REGISTRY_ADDRESS };
