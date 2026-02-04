'use client';

import { useState } from 'react';
import { useRegisterAgent } from '@cnidarian/auth';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Rocket, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RegisterAgentButtonProps {
  /** Called after successful registration */
  onSuccess?: (agentId: bigint) => void;
}

export function RegisterAgentButton({ onSuccess }: RegisterAgentButtonProps) {
  const { user } = useAuth();
  const {
    register,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
    error,
    reset,
  } = useRegisterAgent();

  const [agentName, setAgentName] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentName.trim()) return;

    // Generate metadata URI (in production, this would be IPFS or similar)
    const metadata = JSON.stringify({
      name: agentName,
      owner: user?.id,
      createdAt: new Date().toISOString(),
      version: '1.0.0',
    });
    const metadataUri = `data:application/json;base64,${btoa(metadata)}`;

    register(agentName.trim(), metadataUri);
  };

  const handleReset = () => {
    reset();
    setAgentName('');
    setShowForm(false);
  };

  // Show success state
  if (isConfirmed) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-medium">Agent registered on-chain!</span>
        </div>
        {hash && (
          <a
            href={`https://sepolia.basescan.org/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
          >
            View transaction
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
        <button
          onClick={handleReset}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Register another
        </button>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">Registration failed</span>
        </div>
        <p className="text-sm text-muted-foreground">
          {error.message || 'An error occurred during registration'}
        </p>
        <button
          onClick={handleReset}
          className="text-sm text-primary hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  // Show confirming state
  if (isConfirming) {
    return (
      <div className="flex items-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <div>
          <p className="font-medium text-foreground">Confirming transaction...</p>
          <p className="text-sm text-muted-foreground">
            Waiting for block confirmation
          </p>
        </div>
      </div>
    );
  }

  // Show pending state
  if (isPending) {
    return (
      <div className="flex items-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <div>
          <p className="font-medium text-foreground">Awaiting signature...</p>
          <p className="text-sm text-muted-foreground">
            Please confirm in your wallet
          </p>
        </div>
      </div>
    );
  }

  // Show form or initial button
  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
      >
        <Rocket className="w-4 h-4" />
        Register Agent On-Chain
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="agentName"
          className="block text-sm font-medium text-foreground mb-1"
        >
          Agent Name
        </label>
        <input
          id="agentName"
          type="text"
          value={agentName}
          onChange={(e) => setAgentName(e.target.value)}
          placeholder="My AI Agent"
          className={cn(
            'w-full px-3 py-2 rounded-lg border bg-background',
            'focus:outline-none focus:ring-2 focus:ring-primary/50',
            'placeholder:text-muted-foreground'
          )}
          autoFocus
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={!agentName.trim()}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
            agentName.trim()
              ? 'bg-primary text-primary-foreground hover:bg-primary/90'
              : 'bg-muted text-muted-foreground cursor-not-allowed'
          )}
        >
          <Rocket className="w-4 h-4" />
          Register
        </button>
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
