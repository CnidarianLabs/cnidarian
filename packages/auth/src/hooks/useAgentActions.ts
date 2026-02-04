/**
 * useAgentActions - Hooks for updating and managing agents
 */
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useAgentRegistry, type UseAgentRegistryConfig } from './useAgentRegistry.js';

export interface UseUpdateMetadataReturn {
  updateMetadata: (agentId: bigint, metadataUri: string) => void;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  hash?: `0x${string}`;
  error: Error | null;
  reset: () => void;
}

export interface UseDeactivateAgentReturn {
  deactivate: (agentId: bigint) => void;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  hash?: `0x${string}`;
  error: Error | null;
  reset: () => void;
}

export interface UseReactivateAgentReturn {
  reactivate: (agentId: bigint) => void;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  hash?: `0x${string}`;
  error: Error | null;
  reset: () => void;
}

/**
 * Hook to update agent metadata
 *
 * @example
 * ```tsx
 * const { updateMetadata, isPending, isConfirmed } = useUpdateMetadata();
 *
 * const handleUpdate = () => {
 *   updateMetadata(agentId, 'ipfs://new-metadata');
 * };
 * ```
 */
export function useUpdateMetadata(config?: UseAgentRegistryConfig): UseUpdateMetadataReturn {
  const { address, abi } = useAgentRegistry(config);

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const updateMetadata = (agentId: bigint, metadataUri: string) => {
    writeContract({
      address,
      abi,
      functionName: 'updateMetadata',
      args: [agentId, metadataUri],
    });
  };

  return {
    updateMetadata,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
    error: writeError,
    reset,
  };
}

/**
 * Hook to deactivate an agent
 *
 * @example
 * ```tsx
 * const { deactivate, isPending, isConfirmed } = useDeactivateAgent();
 *
 * const handleDeactivate = () => {
 *   if (confirm('Are you sure?')) {
 *     deactivate(agentId);
 *   }
 * };
 * ```
 */
export function useDeactivateAgent(config?: UseAgentRegistryConfig): UseDeactivateAgentReturn {
  const { address, abi } = useAgentRegistry(config);

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const deactivate = (agentId: bigint) => {
    writeContract({
      address,
      abi,
      functionName: 'deactivateAgent',
      args: [agentId],
    });
  };

  return {
    deactivate,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
    error: writeError,
    reset,
  };
}

/**
 * Hook to reactivate a deactivated agent
 *
 * @example
 * ```tsx
 * const { reactivate, isPending, isConfirmed } = useReactivateAgent();
 *
 * const handleReactivate = () => {
 *   reactivate(agentId);
 * };
 * ```
 */
export function useReactivateAgent(config?: UseAgentRegistryConfig): UseReactivateAgentReturn {
  const { address, abi } = useAgentRegistry(config);

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const reactivate = (agentId: bigint) => {
    writeContract({
      address,
      abi,
      functionName: 'reactivateAgent',
      args: [agentId],
    });
  };

  return {
    reactivate,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
    error: writeError,
    reset,
  };
}
