import type { Request, Response, NextFunction } from 'express';
import type { ErrorResponse } from '../types.js';

/**
 * User information extracted from auth token
 */
export interface AuthUser {
  userId: string;
  email?: string;
}

/**
 * Extended request with authentication info
 */
export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

/**
 * Auth provider interface - can be implemented by Privy, custom JWT, etc.
 */
export interface AuthProvider {
  /**
   * Verify a token and return user info, or null if invalid
   */
  verifyToken(token: string): Promise<AuthUser | null>;
}

/**
 * Extract bearer token from Authorization header
 */
function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  // Handle "Bearer <token>" format (case-insensitive)
  const match = authHeader.match(/^bearer\s+(.+)$/i);
  if (!match) {
    return null;
  }

  const token = match[1].trim();
  return token || null;
}

/**
 * Creates authentication middleware that requires a valid token
 */
export function createAuthMiddleware(provider: AuthProvider) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthenticatedRequest;
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      const response: ErrorResponse = {
        error: 'Unauthorized',
        message: 'Missing or invalid authorization header',
        statusCode: 401,
      };
      return res.status(401).json(response);
    }

    try {
      const user = await provider.verifyToken(token);

      if (!user) {
        const response: ErrorResponse = {
          error: 'Unauthorized',
          message: 'Invalid or expired token',
          statusCode: 401,
        };
        return res.status(401).json(response);
      }

      // Attach user info to request
      authReq.userId = user.userId;
      authReq.userEmail = user.email;

      next();
    } catch (error) {
      // Auth provider error - treat as internal error
      console.error('Auth provider error:', error);
      const response: ErrorResponse = {
        error: 'Internal Server Error',
        message: 'Authentication service unavailable',
        statusCode: 500,
      };
      return res.status(500).json(response);
    }
  };
}

/**
 * Creates optional authentication middleware
 * Sets user info if token is valid, but doesn't require auth
 */
export function createOptionalAuthMiddleware(provider: AuthProvider) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthenticatedRequest;
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      // No token - continue without auth
      return next();
    }

    try {
      const user = await provider.verifyToken(token);

      if (user) {
        // Valid token - attach user info
        authReq.userId = user.userId;
        authReq.userEmail = user.email;
      }
      // Invalid token - continue without auth (don't fail)
    } catch (error) {
      // Auth provider error - log but continue
      console.error('Auth provider error (optional):', error);
    }

    next();
  };
}

/**
 * Creates a mock auth provider for testing
 */
export function createMockAuthProvider(
  users: Map<string, AuthUser> = new Map([
    ['test-token', { userId: 'test-user', email: 'test@example.com' }],
  ])
): AuthProvider {
  return {
    async verifyToken(token: string): Promise<AuthUser | null> {
      return users.get(token) || null;
    },
  };
}
