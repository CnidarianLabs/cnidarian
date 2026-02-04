'use client';

import { useAuth } from '@/hooks/useAuth';
import { usePrivy } from '@privy-io/react-auth';
import { VerificationCard, type VerificationStatus } from './verification-card';
import { RegisterAgentButton } from './register-agent-button';
import { SyncVerificationsButton } from './sync-verifications-button';
import { useMyAgents } from '@cnidarian/auth';
import { CheckCircle2, Loader2, Link2 } from 'lucide-react';

interface VerificationStep {
  id: string;
  title: string;
  description: string;
  platform: 'email' | 'wallet' | 'twitter' | 'github' | 'discord' | 'onchain';
  required: boolean;
}

const VERIFICATION_STEPS: VerificationStep[] = [
  {
    id: 'email',
    title: 'Email Verified',
    description: 'Verify your email address for account recovery',
    platform: 'email',
    required: true,
  },
  {
    id: 'wallet',
    title: 'Wallet Connected',
    description: 'Connect or create a wallet for on-chain transactions',
    platform: 'wallet',
    required: true,
  },
  {
    id: 'twitter',
    title: 'Twitter Linked',
    description: 'Link your Twitter/X account for social verification',
    platform: 'twitter',
    required: false,
  },
  {
    id: 'github',
    title: 'GitHub Linked',
    description: 'Link your GitHub account for developer verification',
    platform: 'github',
    required: false,
  },
  {
    id: 'discord',
    title: 'Discord Linked',
    description: 'Link your Discord account for community verification',
    platform: 'discord',
    required: false,
  },
  {
    id: 'onchain',
    title: 'Agent Registered',
    description: 'Register your agent on Base for on-chain accountability',
    platform: 'onchain',
    required: true,
  },
];

export function VerificationChecklist() {
  const { user, ready } = useAuth();
  const { linkEmail, linkWallet, linkTwitter, linkGithub, linkDiscord } = usePrivy();

  // Get user's wallet address for checking agents
  const walletAddress = user?.wallet?.address as `0x${string}` | undefined;
  const { agents, isLoading: agentsLoading } = useMyAgents(walletAddress);

  if (!ready) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const getStepStatus = (step: VerificationStep): VerificationStatus => {
    if (!user) return 'pending';

    switch (step.platform) {
      case 'email':
        return user.linkedAccounts.some((a) => a.type === 'email')
          ? 'complete'
          : 'available';
      case 'wallet':
        return user.wallet ? 'complete' : 'available';
      case 'twitter':
        return user.linkedAccounts.some((a) => a.type === 'twitter')
          ? 'complete'
          : 'available';
      case 'github':
        return user.linkedAccounts.some((a) => a.type === 'github')
          ? 'complete'
          : 'available';
      case 'discord':
        return user.linkedAccounts.some((a) => a.type === 'discord')
          ? 'complete'
          : 'available';
      case 'onchain':
        // Check if user has any registered agents
        if (agentsLoading) return 'pending';
        return agents && agents.length > 0 ? 'complete' : 'available';
      default:
        return 'pending';
    }
  };

  const getLinkedHandle = (platform: string): string | undefined => {
    if (!user) return undefined;

    switch (platform) {
      case 'email': {
        const emailAccount = user.linkedAccounts.find((a) => a.type === 'email');
        return emailAccount?.email;
      }
      case 'wallet':
        return user.wallet?.address
          ? `${user.wallet.address.slice(0, 6)}...${user.wallet.address.slice(-4)}`
          : undefined;
      case 'twitter': {
        const twitterAccount = user.linkedAccounts.find((a) => a.type === 'twitter');
        return twitterAccount?.username ? `@${twitterAccount.username}` : undefined;
      }
      case 'github': {
        const githubAccount = user.linkedAccounts.find((a) => a.type === 'github');
        return githubAccount?.username;
      }
      case 'discord': {
        const discordAccount = user.linkedAccounts.find((a) => a.type === 'discord');
        return discordAccount?.username;
      }
      case 'onchain':
        return agents && agents.length > 0
          ? `${agents.length} agent${agents.length > 1 ? 's' : ''} registered`
          : undefined;
      default:
        return undefined;
    }
  };

  const getLinkAction = (platform: string): (() => void) | undefined => {
    switch (platform) {
      case 'email':
        return linkEmail;
      case 'wallet':
        return linkWallet;
      case 'twitter':
        return linkTwitter;
      case 'github':
        return linkGithub;
      case 'discord':
        return linkDiscord;
      default:
        return undefined;
    }
  };

  const completedCount = VERIFICATION_STEPS.filter(
    (step) => getStepStatus(step) === 'complete'
  ).length;
  const totalCount = VERIFICATION_STEPS.length;
  const progress = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <div className="bg-card rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-medium text-muted-foreground">
            Verification Progress
          </span>
          <span className="text-sm font-bold text-primary">
            {completedCount} of {totalCount}
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-3">
          <div
            className="bg-gradient-to-r from-primary to-primary/70 h-3 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Verification Cards */}
      <div className="space-y-4">
        {VERIFICATION_STEPS.map((step, index) => {
          const status = getStepStatus(step);
          const handle = getLinkedHandle(step.platform);
          const linkAction = getLinkAction(step.platform);

          return (
            <VerificationCard
              key={step.id}
              step={index + 1}
              title={step.title}
              description={step.description}
              status={status}
              required={step.required}
              handle={handle}
              onConnect={step.platform === 'onchain' ? undefined : linkAction}
              isOnChain={step.platform === 'onchain'}
            >
              {step.platform === 'onchain' && status !== 'complete' && (
                <RegisterAgentButton />
              )}
            </VerificationCard>
          );
        })}
      </div>

      {/* Sync Verifications Section - shows after agent is registered */}
      {agents && agents.length > 0 && (
        <div className="bg-card rounded-xl shadow-sm border p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Link2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                Sync Verifications On-Chain
              </h3>
              <p className="text-sm text-muted-foreground">
                Record your linked accounts on Base for transparency
              </p>
            </div>
          </div>
          <SyncVerificationsButton />
        </div>
      )}

      {/* Completion Message */}
      {completedCount === totalCount && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 text-center">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-2">
            Fully Verified!
          </h3>
          <p className="text-green-600 dark:text-green-400">
            Your identity is verified and your agent is registered on-chain.
          </p>
        </div>
      )}
    </div>
  );
}
