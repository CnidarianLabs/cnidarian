// Server exports
export { createApp, startServer } from './server.js';

// Validation exports
export {
  validateSecrets,
  validateSecretsOrExit,
  getValidationStatus,
} from './utils/validate-secrets.js';
export type { ValidationResult, SecretConfig } from './utils/validate-secrets.js';

// WebSocket exports
export { createWebSocketHandler } from './websocket/index.js';
export type { WebSocketHandlerConfig } from './websocket/index.js';

// Auth middleware exports
export {
  createAuthMiddleware,
  createOptionalAuthMiddleware,
  createMockAuthProvider,
} from './middleware/index.js';
export type {
  AuthProvider,
  AuthUser,
  AuthenticatedRequest,
} from './middleware/index.js';

// Privy provider exports
export {
  createPrivyProvider,
  createMockPrivyProvider,
  createPrivyProviderFromEnv,
} from './providers/privy.js';
export type { PrivyConfig } from './providers/privy.js';

// Store exports
export { createInMemoryAgentStore } from './stores/memory.js';
export { createInMemoryKeyStore } from './stores/keys.js';

// Route exports
export { createAgentRoutes } from './routes/agents.js';
export { createMessageRoutes } from './routes/messages.js';
export { createKeyRoutes } from './routes/keys.js';

// Provider exports
export {
  createMockOrchestratorProvider,
  createOrchestratorProvider,
} from './providers/orchestrator.js';
export type { OrchestratorProvider } from './providers/orchestrator.js';

// Type exports
export type {
  AppConfig,
  CorsConfig,
  RateLimitConfig,
  LoggerFunction,
  HealthResponse,
  ErrorResponse,
  Agent,
  AgentResponse,
  AgentStatus,
  CreateAgentRequest,
  UpdateAgentRequest,
  ListAgentsResponse,
  SendMessageRequest,
  SendMessageResponse,
  AgentStore,
  ApiKey,
  ApiKeyResponse,
  CreateKeyRequest,
  KeyProvider,
  KeyStore,
} from './types.js';

// Schema exports
export {
  AgentStatusSchema,
  CreateAgentSchema,
  UpdateAgentSchema,
  SendMessageSchema,
  KeyProviderSchema,
  CreateKeySchema,
} from './types.js';
