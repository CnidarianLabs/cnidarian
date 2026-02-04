'use client';

import { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { LoginButton } from './login-button';
import { Loader2, Shield } from 'lucide-react';

interface AuthGuardProps {
  children: ReactNode;
  /** Fallback content when not authenticated (default: login prompt) */
  fallback?: ReactNode;
  /** Show loading state while auth is initializing */
  showLoading?: boolean;
}

/**
 * Auth guard component
 *
 * Renders children only when user is authenticated.
 * Shows login prompt or custom fallback otherwise.
 *
 * @example
 * ```tsx
 * <AuthGuard>
 *   <ProtectedContent />
 * </AuthGuard>
 * ```
 */
export function AuthGuard({
  children,
  fallback,
  showLoading = true,
}: AuthGuardProps) {
  const { ready, authenticated } = useAuth();

  // Show loading while auth is initializing
  if (!ready && showLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // Show fallback or login prompt if not authenticated
  if (!authenticated) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] p-8">
        <Shield className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Authentication Required
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-center mb-6 max-w-md">
          Please sign in to access this content. You can use your email, social
          accounts, or wallet.
        </p>
        <LoginButton variant="primary" />
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Hook version for conditional rendering
 */
export function useRequireAuth(): {
  ready: boolean;
  authenticated: boolean;
  showAuth: boolean;
} {
  const { ready, authenticated } = useAuth();
  return {
    ready,
    authenticated,
    showAuth: ready && !authenticated,
  };
}
