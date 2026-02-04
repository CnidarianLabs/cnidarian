'use client';

import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { setAuthTokenGetter, clearAuthTokenGetter } from '@/lib/api';

/**
 * Connects auth state to API client
 *
 * This component must be rendered inside PrivyProvider.
 * It sets up the auth token getter for API requests.
 */
export function AuthApiConnector() {
  const { authenticated, getAccessToken } = useAuth();

  useEffect(() => {
    if (authenticated) {
      setAuthTokenGetter(getAccessToken);
    } else {
      clearAuthTokenGetter();
    }

    return () => {
      clearAuthTokenGetter();
    };
  }, [authenticated, getAccessToken]);

  // Listen for unauthorized events
  useEffect(() => {
    function handleUnauthorized() {
      console.warn('Received 401 response - user may need to re-authenticate');
      // Could trigger a re-login flow here
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  return null;
}
