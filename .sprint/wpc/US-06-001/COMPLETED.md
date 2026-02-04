# US-06-001: Express Server Setup

**Story**: As a developer, I want an Express server with TypeScript, so that external clients can interact with Cnidarian.

**Sprint**: 06 - API Foundation
**Points**: 2
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/api/package.json` - Package configuration
- `/packages/api/tsconfig.json` - TypeScript configuration
- `/packages/api/tsup.config.ts` - Build configuration
- `/packages/api/vitest.config.ts` - Test configuration
- `/packages/api/src/types.ts` - TypeScript type definitions
- `/packages/api/src/server.ts` - Express app factory
- `/packages/api/src/index.ts` - Public exports
- `/packages/api/tests/health.test.ts` - 12 comprehensive tests

### Acceptance Criteria Met
- [x] Express server with TypeScript configuration
- [x] Health check endpoint (`GET /health`) returning `{ status: 'ok' }`
- [x] CORS configured for allowed origins (configurable)
- [x] Request logging with structured logs (method, path, status, duration)
- [x] Error handling middleware with consistent error format
- [x] Security headers via helmet

---

## Implementation

### Server Factory

```typescript
export function createApp(config?: AppConfig): Express;
export function startServer(app: Express, port?: number): Promise<{ server, close }>;
```

### AppConfig Interface

```typescript
interface AppConfig {
  cors?: CorsConfig;
  logger?: LoggerFunction;
  rateLimit?: RateLimitConfig;
  agentStore?: AgentStore;
  orchestratorProvider?: OrchestratorProvider;
}
```

### Health Response

```typescript
interface HealthResponse {
  status: 'ok';
  timestamp: string;
  version: string;
}
```

### Error Response (consistent format)

```typescript
interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}
```

---

## Test Results

```
✓ tests/health.test.ts (12 tests) 26ms
  ✓ Health Endpoint (4 tests)
    ✓ returns 200 status code
    ✓ returns status ok
    ✓ includes server timestamp
    ✓ includes version
  ✓ CORS (3 tests)
    ✓ allows requests from configured origins
    ✓ allows all origins when configured with *
    ✓ handles preflight requests
  ✓ Error Handling (2 tests)
    ✓ returns 404 for unknown routes
    ✓ returns consistent error format
  ✓ Request Logging (2 tests)
    ✓ logs request method and path
    ✓ logs response status
  ✓ Security Headers (1 test)
    ✓ sets security headers via helmet
```

---

## TDD Workflow

1. **RED**: Wrote 12 failing tests defining expected behavior
2. **GREEN**: Implemented Express app factory to pass all tests
3. **REFACTOR**: Clean implementation, no refactoring needed

---

## Dependencies Added

```json
{
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.18.2",
    "helmet": "^7.1.0",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/supertest": "^6.0.2",
    "supertest": "^6.3.4"
  }
}
```

---

## Notes

- Server uses app factory pattern for testability
- Default logger writes to console with timestamp
- CORS defaults to allowing all origins (configurable)
- Helmet adds security headers automatically
