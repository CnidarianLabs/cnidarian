import { describe, it, expect, beforeEach, vi } from 'vitest';
import express, { Express } from 'express';
import request from 'supertest';
import {
  createAuthMiddleware,
  createOptionalAuthMiddleware,
  type AuthProvider,
  type AuthenticatedRequest,
} from '../src/middleware/auth.js';

// Mock auth provider for testing
function createMockAuthProvider(options: {
  validTokens?: Map<string, { userId: string; email?: string }>;
  shouldFail?: boolean;
} = {}): AuthProvider {
  const validTokens = options.validTokens || new Map([
    ['valid-token-123', { userId: 'user-1', email: 'test@example.com' }],
    ['valid-token-456', { userId: 'user-2', email: 'other@example.com' }],
  ]);

  return {
    async verifyToken(token: string) {
      if (options.shouldFail) {
        throw new Error('Auth service unavailable');
      }

      const user = validTokens.get(token);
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

describe('Auth Middleware', () => {
  let app: Express;

  describe('Required Auth', () => {
    beforeEach(() => {
      app = express();
      const authProvider = createMockAuthProvider();
      const authMiddleware = createAuthMiddleware(authProvider);

      // Protected route
      app.get('/api/protected', authMiddleware, (req, res) => {
        const authReq = req as AuthenticatedRequest;
        res.json({
          message: 'success',
          userId: authReq.userId,
          userEmail: authReq.userEmail,
        });
      });

      // Error handler
      app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
        res.status(500).json({ error: err.message });
      });
    });

    it('allows request with valid token', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'Bearer valid-token-123');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('success');
      expect(res.body.userId).toBe('user-1');
      expect(res.body.userEmail).toBe('test@example.com');
    });

    it('returns 401 for missing authorization header', async () => {
      const res = await request(app).get('/api/protected');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
      expect(res.body.message).toContain('Missing');
    });

    it('returns 401 for malformed authorization header', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'InvalidFormat');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
      expect(res.body.message).toContain('invalid');
    });

    it('returns 401 for invalid token', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
      expect(res.body.message).toContain('Invalid');
    });

    it('returns 401 for empty token', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'Bearer ');

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
    });

    it('handles auth provider errors gracefully', async () => {
      const failingApp = express();
      const failingProvider = createMockAuthProvider({ shouldFail: true });
      const authMiddleware = createAuthMiddleware(failingProvider);

      failingApp.get('/api/protected', authMiddleware, (req, res) => {
        res.json({ message: 'success' });
      });

      const res = await request(failingApp)
        .get('/api/protected')
        .set('Authorization', 'Bearer valid-token-123');

      expect(res.status).toBe(500);
      expect(res.body.error).toBe('Internal Server Error');
    });

    it('extracts user info correctly for different users', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'Bearer valid-token-456');

      expect(res.status).toBe(200);
      expect(res.body.userId).toBe('user-2');
      expect(res.body.userEmail).toBe('other@example.com');
    });
  });

  describe('Optional Auth', () => {
    beforeEach(() => {
      app = express();
      const authProvider = createMockAuthProvider();
      const optionalAuth = createOptionalAuthMiddleware(authProvider);

      // Route that works with or without auth
      app.get('/api/public', optionalAuth, (req, res) => {
        const authReq = req as AuthenticatedRequest;
        res.json({
          authenticated: !!authReq.userId,
          userId: authReq.userId || null,
        });
      });
    });

    it('sets user info when valid token provided', async () => {
      const res = await request(app)
        .get('/api/public')
        .set('Authorization', 'Bearer valid-token-123');

      expect(res.status).toBe(200);
      expect(res.body.authenticated).toBe(true);
      expect(res.body.userId).toBe('user-1');
    });

    it('allows request without token', async () => {
      const res = await request(app).get('/api/public');

      expect(res.status).toBe(200);
      expect(res.body.authenticated).toBe(false);
      expect(res.body.userId).toBeNull();
    });

    it('allows request with invalid token (treats as unauthenticated)', async () => {
      const res = await request(app)
        .get('/api/public')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(200);
      expect(res.body.authenticated).toBe(false);
      expect(res.body.userId).toBeNull();
    });
  });

  describe('Token Extraction', () => {
    beforeEach(() => {
      app = express();
      const authProvider = createMockAuthProvider();
      const authMiddleware = createAuthMiddleware(authProvider);

      app.get('/api/test', authMiddleware, (req, res) => {
        res.json({ userId: (req as AuthenticatedRequest).userId });
      });
    });

    it('handles "Bearer" prefix case-insensitively', async () => {
      const res = await request(app)
        .get('/api/test')
        .set('Authorization', 'bearer valid-token-123');

      expect(res.status).toBe(200);
    });

    it('handles extra whitespace', async () => {
      const res = await request(app)
        .get('/api/test')
        .set('Authorization', 'Bearer   valid-token-123');

      expect(res.status).toBe(200);
    });
  });

  describe('Rate Limiting by User', () => {
    it('includes userId in rate limit key', async () => {
      app = express();
      const authProvider = createMockAuthProvider();
      const authMiddleware = createAuthMiddleware(authProvider);
      const rateLimitKeys: string[] = [];

      // Mock rate limiter that captures keys
      const mockRateLimiter = (req: express.Request, _res: express.Response, next: express.NextFunction) => {
        const authReq = req as AuthenticatedRequest;
        rateLimitKeys.push(authReq.userId || 'anonymous');
        next();
      };

      app.get('/api/limited', authMiddleware, mockRateLimiter, (req, res) => {
        res.json({ success: true });
      });

      await request(app)
        .get('/api/limited')
        .set('Authorization', 'Bearer valid-token-123');

      await request(app)
        .get('/api/limited')
        .set('Authorization', 'Bearer valid-token-456');

      expect(rateLimitKeys).toContain('user-1');
      expect(rateLimitKeys).toContain('user-2');
    });
  });
});

describe('Public Routes', () => {
  it('health endpoint remains accessible without auth', async () => {
    const app = express();
    const authProvider = createMockAuthProvider();
    const authMiddleware = createAuthMiddleware(authProvider);

    // Public route - no auth middleware
    app.get('/health', (req, res) => {
      res.json({ status: 'ok' });
    });

    // Protected route
    app.get('/api/protected', authMiddleware, (req, res) => {
      res.json({ message: 'protected' });
    });

    // Health should work without token
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');

    // Protected should fail without token
    const protectedRes = await request(app).get('/api/protected');
    expect(protectedRes.status).toBe(401);
  });
});
