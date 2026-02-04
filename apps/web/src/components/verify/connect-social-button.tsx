'use client';

import { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConnectSocialButtonProps {
  platform: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function ConnectSocialButton({
  platform,
  icon,
  onClick,
  disabled,
  loading,
}: ConnectSocialButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
        disabled || loading
          ? 'bg-muted text-muted-foreground cursor-not-allowed'
          : 'bg-primary text-primary-foreground hover:bg-primary/90'
      )}
    >
      {icon}
      {loading ? 'Connecting...' : `Connect ${platform}`}
      {!loading && <ChevronRight className="w-4 h-4" />}
    </button>
  );
}
