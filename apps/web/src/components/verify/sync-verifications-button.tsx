'use client';

import { usePrivyToChain } from '@/hooks/usePrivyToChain';
import { useMyAgents } from '@cnidarian/auth';
import { useAuth } from '@/hooks/useAuth';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Link2,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SyncVerificationsButtonProps {
  /** Called after all syncs complete */
  onComplete?: () => void;
}

/**
 * Button component to sync Privy linked accounts to on-chain verifications.
 *
 * Shows the number of accounts that can be synced and handles the
 * transaction flow for each verification.
 */
export function SyncVerificationsButton({ onComplete }: SyncVerificationsButtonProps) {
  const { user } = useAuth();
  const walletAddress = user?.wallet?.address as `0x${string}` | undefined;
  const { agents } = useMyAgents(walletAddress);

  // Use the first agent for now
  const agentId = agents?.[0];
  const {
    syncStatus,
    syncAll,
    isSyncing,
    unsyncedCount,
    syncedCount,
  } = usePrivyToChain(agentId);

  // No agent registered yet
  if (!agentId) {
    return (
      <div className="text-sm text-muted-foreground">
        Register an agent first to sync verifications on-chain.
      </div>
    );
  }

  // All synced
  if (unsyncedCount === 0 && syncedCount > 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-medium">
            {syncedCount} verification{syncedCount > 1 ? 's' : ''} synced on-chain
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {syncStatus
            .filter((s) => s.status === 'synced')
            .map((s) => (
              <span
                key={s.platform}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full"
              >
                <CheckCircle2 className="w-3 h-3" />
                {s.platform}
              </span>
            ))}
        </div>
      </div>
    );
  }

  // Syncing state
  if (isSyncing) {
    const syncingPlatform = syncStatus.find((s) => s.status === 'syncing');
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <div>
            <p className="font-medium text-foreground">
              Syncing {syncingPlatform?.platform || 'verification'}...
            </p>
            <p className="text-sm text-muted-foreground">
              Please confirm in your wallet if prompted
            </p>
          </div>
        </div>

        {/* Progress indicators */}
        <div className="flex flex-wrap gap-2">
          {syncStatus.map((s) => (
            <span
              key={s.platform}
              className={cn(
                'inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full',
                s.status === 'synced'
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                  : s.status === 'syncing'
                  ? 'bg-primary/10 text-primary'
                  : s.status === 'error'
                  ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {s.status === 'syncing' && (
                <Loader2 className="w-3 h-3 animate-spin" />
              )}
              {s.status === 'synced' && <CheckCircle2 className="w-3 h-3" />}
              {s.status === 'error' && <AlertCircle className="w-3 h-3" />}
              {s.platform}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // Error state - show errors and retry button
  const hasErrors = syncStatus.some((s) => s.status === 'error');
  if (hasErrors) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">Some verifications failed</span>
        </div>
        <div className="space-y-1">
          {syncStatus
            .filter((s) => s.status === 'error')
            .map((s) => (
              <p key={s.platform} className="text-sm text-muted-foreground">
                {s.platform}: {s.error}
              </p>
            ))}
        </div>
        <button
          onClick={syncAll}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
        >
          <Link2 className="w-4 h-4" />
          Retry Failed
        </button>
      </div>
    );
  }

  // Ready to sync
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        You have {unsyncedCount} linked account{unsyncedCount > 1 ? 's' : ''} that can be
        verified on-chain for increased trust.
      </p>
      <div className="flex flex-wrap gap-2 mb-3">
        {syncStatus
          .filter((s) => s.status === 'pending')
          .map((s) => (
            <span
              key={s.platform}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded-full"
            >
              {s.platform}: {s.handle}
            </span>
          ))}
      </div>
      <button
        onClick={async () => {
          await syncAll();
          onComplete?.();
        }}
        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
      >
        <Link2 className="w-4 h-4" />
        Sync {unsyncedCount} Verification{unsyncedCount > 1 ? 's' : ''} to Chain
      </button>
      <p className="text-xs text-muted-foreground">
        This will record your linked accounts on Base Sepolia for on-chain accountability.
      </p>
    </div>
  );
}
