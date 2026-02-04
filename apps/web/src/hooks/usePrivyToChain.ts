'use client';

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from './useAuth';
import {
  useAddVerification,
  useAgentVerifications,
  VERIFICATION_PLATFORMS,
} from '@cnidarian/auth';

interface VerificationSync {
  platform: string;
  handle: string;
  status: 'pending' | 'syncing' | 'synced' | 'error';
  error?: string;
  txHash?: string;
}

interface UsePrivyToChainReturn {
  /** Current sync status for each platform */
  syncStatus: VerificationSync[];
  /** Sync a specific platform to chain */
  syncPlatform: (platform: string) => Promise<void>;
  /** Sync all linked platforms to chain */
  syncAll: () => Promise<void>;
  /** Whether any sync is in progress */
  isSyncing: boolean;
  /** Count of platforms not yet synced */
  unsyncedCount: number;
  /** Count of platforms already synced on chain */
  syncedCount: number;
}

/**
 * Hook to bridge Privy linked accounts to on-chain verifications.
 *
 * Reads linked accounts from Privy and allows syncing them to the
 * AgentRegistry contract as on-chain verifications.
 *
 * @example
 * ```tsx
 * function VerifyButton({ agentId }: { agentId: bigint }) {
 *   const { syncStatus, syncAll, isSyncing } = usePrivyToChain(agentId);
 *
 *   return (
 *     <button onClick={syncAll} disabled={isSyncing}>
 *       {isSyncing ? 'Syncing...' : 'Sync to Chain'}
 *     </button>
 *   );
 * }
 * ```
 */
export function usePrivyToChain(agentId: bigint | undefined): UsePrivyToChainReturn {
  const { user } = useAuth();
  const { addVerification, isPending, isConfirming, isConfirmed, error, hash, reset } =
    useAddVerification();
  const { verifications: onChainVerifications } = useAgentVerifications(agentId);

  const [syncStatus, setSyncStatus] = useState<VerificationSync[]>([]);
  const [currentPlatform, setCurrentPlatform] = useState<string | null>(null);

  // Get linked platforms from Privy user
  const getLinkedPlatforms = useCallback((): VerificationSync[] => {
    if (!user) return [];

    const platforms: VerificationSync[] = [];

    for (const account of user.linkedAccounts) {
      let platform: string | null = null;
      let handle: string | null = null;

      switch (account.type) {
        case 'email':
          platform = 'email';
          handle = account.email || null;
          break;
        case 'wallet':
          platform = 'wallet';
          handle = account.address || null;
          break;
        case 'twitter':
          platform = 'twitter';
          handle = account.username || null;
          break;
        case 'github':
          platform = 'github';
          handle = account.username || null;
          break;
        case 'discord':
          platform = 'discord';
          handle = account.username || null;
          break;
        case 'google':
          platform = 'google';
          handle = account.email || null;
          break;
      }

      if (platform && handle && Object.values(VERIFICATION_PLATFORMS).includes(platform as any)) {
        // Check if already verified on chain
        const isOnChain = onChainVerifications?.some(
          (v) => v.platform === platform && v.handle === handle
        );

        platforms.push({
          platform,
          handle,
          status: isOnChain ? 'synced' : 'pending',
        });
      }
    }

    return platforms;
  }, [user, onChainVerifications]);

  // Initialize sync status
  const initializeSyncStatus = useCallback(() => {
    setSyncStatus(getLinkedPlatforms());
  }, [getLinkedPlatforms]);

  // Sync a specific platform
  const syncPlatform = useCallback(
    async (platform: string) => {
      if (!user || !agentId) return;

      const linkedPlatforms = getLinkedPlatforms();
      const platformData = linkedPlatforms.find((p) => p.platform === platform);

      if (!platformData || platformData.status === 'synced') return;

      // Update status to syncing
      setSyncStatus((prev) =>
        prev.map((p) =>
          p.platform === platform ? { ...p, status: 'syncing' as const } : p
        )
      );
      setCurrentPlatform(platform);

      try {
        // Submit to chain - the hook generates the proof hash internally
        addVerification(agentId, platform, platformData.handle, user.id);

        // Wait for confirmation by monitoring state changes via useEffect
      } catch (err) {
        setSyncStatus((prev) =>
          prev.map((p) =>
            p.platform === platform
              ? {
                  ...p,
                  status: 'error' as const,
                  error: err instanceof Error ? err.message : 'Unknown error',
                }
              : p
          )
        );
      }
    },
    [user, agentId, getLinkedPlatforms, addVerification]
  );

  // Update sync status based on transaction state
  useEffect(() => {
    if (currentPlatform && isConfirmed) {
      setSyncStatus((prev) =>
        prev.map((p) =>
          p.platform === currentPlatform
            ? { ...p, status: 'synced' as const, txHash: hash }
            : p
        )
      );
      setCurrentPlatform(null);
      reset();
    }
  }, [currentPlatform, isConfirmed, hash, reset]);

  useEffect(() => {
    if (currentPlatform && error) {
      setSyncStatus((prev) =>
        prev.map((p) =>
          p.platform === currentPlatform
            ? {
                ...p,
                status: 'error' as const,
                error: error.message,
              }
            : p
        )
      );
      setCurrentPlatform(null);
      reset();
    }
  }, [currentPlatform, error, reset]);

  // Sync all unsynced platforms
  const syncAll = useCallback(async () => {
    const linkedPlatforms = getLinkedPlatforms();
    const unsynced = linkedPlatforms.filter((p) => p.status === 'pending');

    for (const platform of unsynced) {
      await syncPlatform(platform.platform);
      // Wait a bit between syncs to allow state updates
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }, [getLinkedPlatforms, syncPlatform]);

  // Initialize sync status when user changes
  useEffect(() => {
    if (user) {
      initializeSyncStatus();
    }
  }, [user, initializeSyncStatus]);

  const isSyncing = isPending || isConfirming || currentPlatform !== null;
  const unsyncedCount = syncStatus.filter((s) => s.status === 'pending').length;
  const syncedCount = syncStatus.filter((s) => s.status === 'synced').length;

  return {
    syncStatus,
    syncPlatform,
    syncAll,
    isSyncing,
    unsyncedCount,
    syncedCount,
  };
}
