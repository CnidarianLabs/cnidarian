'use client';

import { usePrivy, useLogin, useLogout } from '@privy-io/react-auth';
import { useCallback, useMemo } from 'react';

/**
 * Auth user type
 */
export interface AuthUser {
  id: string;
  email?: string;
  wallet?: {
    address: string;
    chainId: number;
  };
  linkedAccounts: Array<{
    type: string;
    address?: string;
    email?: string;
    username?: string;
  }>;
}

/**
 * Auth hook return type
 */
export interface UseAuthReturn {
  /** Whether auth is initialized */
  ready: boolean;
  /** Whether user is authenticated */
  authenticated: boolean;
  /** Current user (null if not authenticated) */
  user: AuthUser | null;
  /** Open login modal */
  login: () => void;
  /** Log out current user */
  logout: () => Promise<void>;
  /** Get access token for API calls */
  getAccessToken: () => Promise<string | null>;
  /** Whether login is in progress */
  isLoggingIn: boolean;
}

/**
 * Hook for authentication using Privy
 *
 * @example
 * ```tsx
 * function Header() {
 *   const { authenticated, user, login, logout } = useAuth();
 *
 *   if (!authenticated) {
 *     return <button onClick={login}>Sign In</button>;
 *   }
 *
 *   return (
 *     <div>
 *       <span>{user?.email}</span>
 *       <button onClick={logout}>Sign Out</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useAuth(): UseAuthReturn {
  const {
    ready,
    authenticated,
    user: privyUser,
    getAccessToken: privyGetAccessToken,
  } = usePrivy();

  const { login, state: loginState } = useLogin({
    onComplete: (user) => {
      console.log('Login complete:', user.id);
    },
    onError: (error) => {
      console.error('Login error:', error);
    },
  });

  const { logout: privyLogout } = useLogout({
    onSuccess: () => {
      console.log('Logout complete');
    },
  });

  // Transform Privy user to our user type
  const user = useMemo<AuthUser | null>(() => {
    if (!privyUser) return null;

    const linkedAccounts = privyUser.linkedAccounts.map((account) => {
      if (account.type === 'email') {
        return { type: 'email', email: account.address };
      }
      if (account.type === 'wallet') {
        return { type: 'wallet', address: account.address };
      }
      if (account.type === 'google_oauth') {
        return { type: 'google', email: account.email };
      }
      if (account.type === 'twitter_oauth') {
        return { type: 'twitter', username: account.username };
      }
      if (account.type === 'discord_oauth') {
        return { type: 'discord', username: account.username };
      }
      return { type: account.type };
    });

    // Get email from linked accounts
    const emailAccount = privyUser.linkedAccounts.find(
      (a) => a.type === 'email'
    );
    const email = emailAccount?.type === 'email' ? emailAccount.address : undefined;

    // Get wallet from linked accounts
    const walletAccount = privyUser.linkedAccounts.find(
      (a) => a.type === 'wallet'
    );
    const wallet =
      walletAccount?.type === 'wallet'
        ? {
            address: walletAccount.address,
            chainId: walletAccount.chainId === 'eip155:1' ? 1 : 0,
          }
        : undefined;

    return {
      id: privyUser.id,
      email,
      wallet,
      linkedAccounts,
    };
  }, [privyUser]);

  // Get access token for API calls
  const getAccessToken = useCallback(async (): Promise<string | null> => {
    try {
      return await privyGetAccessToken();
    } catch {
      return null;
    }
  }, [privyGetAccessToken]);

  // Logout handler
  const logout = useCallback(async () => {
    await privyLogout();
  }, [privyLogout]);

  return {
    ready,
    authenticated,
    user,
    login,
    logout,
    getAccessToken,
    isLoggingIn: loginState.status === 'submitting',
  };
}

/**
 * Mock auth hook for development without Privy
 */
export function useMockAuth(): UseAuthReturn {
  return {
    ready: true,
    authenticated: false,
    user: null,
    login: () => console.log('Mock login called'),
    logout: async () => console.log('Mock logout called'),
    getAccessToken: async () => null,
    isLoggingIn: false,
  };
}
