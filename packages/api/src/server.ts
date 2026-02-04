import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { AppConfig, ErrorResponse, HealthResponse, LoggerFunction } from './types.js';
import { createAgentRoutes } from './routes/agents.js';
import { createMessageRoutes } from './routes/messages.js';
import { createKeyRoutes } from './routes/keys.js';
import { createWebhookRoutes } from './routes/webhooks.js';
import { createSessionRoutes } from './routes/sessions.js';
import { createBrowserRoutes } from './routes/browser.js';
import { createWorkspaceRoutes } from './routes/workspaces.js';
import { createInMemorySessionStore } from './stores/sessions.js';
import { createInMemoryAgentStore } from './stores/memory.js';
import { createInMemoryKeyStore } from './stores/keys.js';
import { createMockOrchestratorProvider } from './providers/orchestrator.js';
import { createWebSocketHandler } from './websocket/handler.js';
import mcpRoutes from './routes/mcp.js';
import environmentsRoutes from './routes/environments.js';

const VERSION = '0.1.0';

/**
 * Creates an Express application with configured middleware
 */
export function createApp(config: AppConfig = {}): Express {
  const app = express();
  const logger = config.logger || defaultLogger;

  // Security headers
  app.use(helmet());

  // CORS configuration
  if (config.cors) {
    app.use(cors({
      origin: config.cors.origin,
      credentials: config.cors.credentials,
    }));
  } else {
    // Default: allow all origins in development
    app.use(cors());
  }

  // Body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logging middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - start;
      logger(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
    });

    next();
  });

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    const response: HealthResponse = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: VERSION,
    };
    res.json(response);
  });

  // Agent routes
  const agentStore = config.agentStore || createInMemoryAgentStore();
  const orchestratorProvider = config.orchestratorProvider || createMockOrchestratorProvider();
  const keyStore = config.keyStore || createInMemoryKeyStore();
  const sessionStore = config.sessionStore || createInMemorySessionStore();

  app.use('/api/agents', createAgentRoutes(agentStore));
  app.use('/api/agents/:id/message', createMessageRoutes(agentStore, orchestratorProvider));
  app.use('/api/keys', createKeyRoutes(keyStore));
  app.use('/api/webhooks', createWebhookRoutes(config.webhookHandler ? { handler: config.webhookHandler } : {}));
  app.use('/api/sessions', createSessionRoutes(sessionStore, agentStore));
  app.use('/api', createBrowserRoutes());
  app.use('/api', createWorkspaceRoutes());
  app.use('/api/mcp', mcpRoutes);
  app.use('/api/environments', environmentsRoutes);

  // 404 handler for unknown routes
  app.use((req: Request, res: Response) => {
    const response: ErrorResponse = {
      error: 'Not Found',
      message: `Route ${req.method} ${req.path} not found`,
      statusCode: 404,
    };
    res.status(404).json(response);
  });

  // Error handling middleware
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logger(`Error: ${err.message}`);

    const statusCode = (err as any).statusCode || 500;
    const response: ErrorResponse = {
      error: err.name || 'Internal Server Error',
      message: process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : err.message,
      statusCode,
    };

    res.status(statusCode).json(response);
  });

  return app;
}

/**
 * Default logger that writes to console
 */
function defaultLogger(message: string): void {
  console.log(`[API] ${new Date().toISOString()} ${message}`);
}

/**
 * Starts the Express server
 *
 * Validates required secrets before starting unless:
 * - SKIP_SECRET_VALIDATION=true
 * - NODE_ENV=test
 * - --skip-validation flag is passed
 */
export async function startServer(
  app: Express,
  port: number = 3001,
  config?: AppConfig
): Promise<{
  server: import('http').Server;
  close: () => Promise<void>;
  wsHandler?: ReturnType<typeof createWebSocketHandler>;
}> {
  // Validate secrets at startup
  const { validateSecretsOrExit } = await import('./utils/validate-secrets.js');
  validateSecretsOrExit();

  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`[API] Server running on http://localhost:${port}`);

      // Attach WebSocket handler if stores are provided
      let wsHandler: ReturnType<typeof createWebSocketHandler> | undefined;

      if (config?.agentStore) {
        wsHandler = createWebSocketHandler(server, {
          agentStore: config.agentStore,
          orchestratorProvider:
            config.orchestratorProvider || createMockOrchestratorProvider(),
          logger: config.logger || defaultLogger,
        });
        console.log(`[API] WebSocket server attached at ws://localhost:${port}/ws/agents/:id`);
      }

      resolve({
        server,
        wsHandler,
        close: () =>
          new Promise((res) => {
            wsHandler?.close();
            server.close(() => res());
          }),
      });
    });
  });
}
