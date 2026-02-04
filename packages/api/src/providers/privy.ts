import type { AuthProvider, AuthUser } from '../middleware/auth.js';

/**
 * Privy SDK configuration
 */
export interface PrivyConfig {
  appId: string;
  appSecret: string;
}

/**
 * Privy token claims structure
 */
interface PrivyClaims {
  userId: string;
  sid?: string; // session id
  iat: number; // issued at
  exp: number; // expiration
  iss: string; // issuer
  aud: string; // audience (app id)
}

/**
 * Creates a Privy auth provider
 *
 * In production, this uses @privy-io/server-auth to verify tokens.
 * For testing without credentials, use createMockPrivyProvider.
 */
export function createPrivyProvider(config: PrivyConfig): AuthProvider {
  // Lazy import to avoid requiring the package in tests
  let privyClient: any = null;

  const getClient = async () => {
    if (!privyClient) {
      try {
        // Dynamic import to allow tests to run without the package
        const { PrivyClient } = await import('@privy-io/server-auth');
        privyClient = new PrivyClient(config.appId, config.appSecret);
      } catch (error) {
        throw new Error(
          'Privy SDK not available. Install @privy-io/server-auth or use createMockPrivyProvider for testing.'
        );
      }
    }
    return privyClient;
  };

  return {
    async verifyToken(token: string): Promise<AuthUser | null> {
      try {
        const client = await getClient();
        const claims = await client.verifyAuthToken(token);

        if (!claims || !claims.userId) {
          return null;
        }

        // Fetch user details to get email
        let email: string | undefined;
        try {
          const user = await client.getUser(claims.userId);
          email = user?.email?.address;
        } catch {
          // User fetch failed, continue without email
        }

        return {
          userId: claims.userId,
          email,
        };
      } catch (error) {
        // Token verification failed
        return null;
      }
    },
  };
}

/**
 * Creates a mock Privy provider for testing
 * Simulates Privy token verification without requiring credentials
 */
export function createMockPrivyProvider(
  options: {
    users?: Map<string, { userId: string; email?: string }>;
    validateFormat?: boolean;
  } = {}
): AuthProvider {
  const users = options.users || new Map([
    ['privy-test-token-1', { userId: 'did:privy:user1', email: 'user1@example.com' }],
    ['privy-test-token-2', { userId: 'did:privy:user2', email: 'user2@example.com' }],
  ]);

  return {
    async verifyToken(token: string): Promise<AuthUser | null> {
      // Optionally validate token format (Privy tokens are JWTs)
      if (options.validateFormat) {
        // Simple JWT format check (3 base64 parts separated by dots)
        const parts = token.split('.');
        if (parts.length !== 3) {
          return null;
        }
      }

      // Look up user by token
      const user = users.get(token);
      if (!user) {
        return null;
      }

      return {
        userId: user.userId,
        email: user.email,
      };
    },
  };
}

/**
 * Creates a Privy provider from environment variables
 */
export function createPrivyProviderFromEnv(): AuthProvider {
  const appId = process.env.PRIVY_APP_ID;
  const appSecret = process.env.PRIVY_APP_SECRET;

  if (!appId || !appSecret) {
    console.warn(
      'PRIVY_APP_ID and PRIVY_APP_SECRET not set, using mock provider'
    );
    return createMockPrivyProvider();
  }

  return createPrivyProvider({ appId, appSecret });
}
