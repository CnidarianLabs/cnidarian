/**
 * useAddVerification - Hook for adding social verifications to agents
 */
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useAgentRegistry, type UseAgentRegistryConfig } from './useAgentRegistry.js';
import { generateProofHash } from '../utils/proofHash.js';

// Re-export utilities from the utils module
export { generateProofHash, VERIFICATION_PLATFORMS, type VerificationPlatform } from '../utils/proofHash.js';

export interface UseAddVerificationReturn {
  /** Add a verification to an agent */
  addVerification: (
    agentId: bigint,
    platform: string,
    handle: string,
    privyUserId: string
  ) => void;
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
 * Hook to add a social verification to an agent
 *
 * @example
 * ```tsx
 * const { addVerification, isPending, isConfirmed, error } = useAddVerification();
 * const { user } = usePrivy();
 *
 * const handleVerifyTwitter = () => {
 *   const twitterAccount = user?.linkedAccounts.find(a => a.type === 'twitter');
 *   if (twitterAccount && user) {
 *     addVerification(
 *       agentId,
 *       'twitter',
 *       twitterAccount.username,
 *       user.id
 *     );
 *   }
 * };
 *
 * if (isPending) return <p>Confirming in wallet...</p>;
 * if (isConfirmed) return <p>Verification recorded on-chain!</p>;
 * ```
 */
export function useAddVerification(config?: UseAgentRegistryConfig): UseAddVerificationReturn {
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

  const addVerification = (
    agentId: bigint,
    platform: string,
    handle: string,
    privyUserId: string
  ) => {
    // Generate proof hash from Privy user data
    const proofHash = generateProofHash(privyUserId, platform, handle);

    writeContract({
      address,
      abi,
      functionName: 'addVerification',
      args: [agentId, platform, handle, proofHash],
    });
  };

  return {
    addVerification,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
    error: writeError,
    reset,
  };
}
