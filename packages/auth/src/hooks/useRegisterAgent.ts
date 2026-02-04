/**
 * useRegisterAgent - Hook for registering new agents on-chain
 */
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useAgentRegistry, type UseAgentRegistryConfig } from './useAgentRegistry.js';

export interface UseRegisterAgentReturn {
  /** Call to register a new agent */
  register: (name: string, metadataUri: string) => void;
  /** Transaction is being prepared/signed */
  isPending: boolean;
  /** Transaction is waiting for confirmation */
  isConfirming: boolean;
  /** Transaction has been confirmed */
  isConfirmed: boolean;
  /** Transaction hash */
  hash?: `0x${string}`;
  /** Error if any */
  error: Error | null;
  /** Reset the hook state */
  reset: () => void;
}

/**
 * Hook to register a new agent on the AgentRegistry contract
 *
 * @example
 * ```tsx
 * const { register, isPending, isConfirmed, hash, error } = useRegisterAgent();
 *
 * const handleSubmit = () => {
 *   register('MyAgent', 'ipfs://Qm...');
 * };
 *
 * if (isPending) return <p>Waiting for wallet...</p>;
 * if (isConfirmed) return <p>Agent registered! TX: {hash}</p>;
 * ```
 */
export function useRegisterAgent(config?: UseAgentRegistryConfig): UseRegisterAgentReturn {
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

  const register = (name: string, metadataUri: string) => {
    writeContract({
      address,
      abi,
      functionName: 'registerAgent',
      args: [name, metadataUri],
    });
  };

  return {
    register,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
    error: writeError,
    reset,
  };
}
