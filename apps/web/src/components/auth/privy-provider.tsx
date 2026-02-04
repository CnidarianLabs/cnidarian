'use client';

import { ReactNode } from 'react';
import { PrivyProvider as BasePrivyProvider } from '@privy-io/react-auth';

interface PrivyProviderProps {
  children: ReactNode;
}

/**
 * Privy authentication provider wrapper
 *
 * Configures Privy with:
 * - Email and wallet login methods
 * - Social logins (Google, Twitter, Discord)
 * - Embedded wallets for non-crypto users
 */
export function PrivyProvider({ children }: PrivyProviderProps) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

  // In development without Privy app ID, render children directly
  if (!appId) {
    console.warn(
      'NEXT_PUBLIC_PRIVY_APP_ID not set. Auth features disabled.'
    );
    return <>{children}</>;
  }

  return (
    <BasePrivyProvider
      appId={appId}
      config={{
        // Login methods
        loginMethods: ['email', 'wallet', 'google', 'twitter', 'discord'],

        // Appearance
        appearance: {
          theme: 'auto',
          accentColor: '#6366f1', // Indigo
          logo: '/logo.svg',
          showWalletLoginFirst: false,
        },

        // Embedded wallets
        embeddedWallets: {
          createOnLogin: 'users-without-wallets',
          noPromptOnSignature: false,
        },

        // Legal
        legal: {
          termsAndConditionsUrl: '/terms',
          privacyPolicyUrl: '/privacy',
        },
      }}
    >
      {children}
    </BasePrivyProvider>
  );
}
