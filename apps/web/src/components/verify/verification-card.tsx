'use client';

import { ReactNode } from 'react';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type VerificationStatus = 'complete' | 'pending' | 'available';

interface VerificationCardProps {
  step: number;
  title: string;
  description: string;
  status: VerificationStatus;
  required: boolean;
  handle?: string;
  onConnect?: () => void;
  isOnChain?: boolean;
  children?: ReactNode;
}

export function VerificationCard({
  step,
  title,
  description,
  status,
  required,
  handle,
  onConnect,
  isOnChain,
  children,
}: VerificationCardProps) {
  const isComplete = status === 'complete';
  const isAvailable = status === 'available';

  return (
    <div
      className={cn(
        'relative bg-card rounded-xl border-2 p-6 transition-all',
        isComplete
          ? 'border-green-300 dark:border-green-700'
          : isAvailable
          ? 'border-primary/50 hover:border-primary'
          : 'border-border opacity-60'
      )}
    >
      {/* Step indicator */}
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center',
            isComplete
              ? 'bg-green-100 dark:bg-green-900/30'
              : isAvailable
              ? 'bg-primary/10'
              : 'bg-muted'
          )}
        >
          {isComplete ? (
            <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
          ) : (
            <span
              className={cn(
                'text-lg font-bold',
                isAvailable
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
            >
              {step}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-foreground">
              {title}
            </h3>
            {required && (
              <span className="text-xs font-medium px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded">
                Required
              </span>
            )}
            {!required && (
              <span className="text-xs font-medium px-2 py-0.5 bg-muted text-muted-foreground rounded">
                Optional
              </span>
            )}
          </div>

          <p className="text-sm text-muted-foreground mb-3">
            {description}
          </p>

          {/* Status / Action */}
          {isComplete && handle && (
            <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Connected as {handle}</span>
            </div>
          )}

          {isAvailable && !isOnChain && onConnect && (
            <button
              onClick={onConnect}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
            >
              Connect
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {/* Custom children (e.g., RegisterAgentButton) */}
          {children}
        </div>
      </div>
    </div>
  );
}
