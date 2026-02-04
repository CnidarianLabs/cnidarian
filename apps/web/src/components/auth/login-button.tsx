'use client';

import { useAuth } from '@/hooks/useAuth';
import { LogIn, Loader2 } from 'lucide-react';

interface LoginButtonProps {
  className?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
}

/**
 * Login button component
 *
 * Opens the Privy login modal when clicked.
 */
export function LoginButton({
  className = '',
  variant = 'primary',
}: LoginButtonProps) {
  const { login, isLoggingIn, ready } = useAuth();

  const baseClasses =
    'inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50';

  const variantClasses = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary:
      'bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700',
    ghost:
      'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
  };

  return (
    <button
      onClick={login}
      disabled={!ready || isLoggingIn}
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
    >
      {isLoggingIn ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogIn className="h-4 w-4" />
      )}
      <span>{isLoggingIn ? 'Signing in...' : 'Sign In'}</span>
    </button>
  );
}
