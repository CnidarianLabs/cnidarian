/**
 * @cnidarian/gateway
 *
 * Message gateway bridging channels to the LangGraph orchestrator.
 */

// Bridge
export { GatewayBridge, createBridge } from './bridge.js';
export type { BridgeConfig } from './bridge.js';

// Session
export { SessionManager, createSessionKey } from './session.js';
export type { SessionManagerConfig, SessionState } from './session.js';

// Types
export type {
  IncomingMessage,
  OutgoingResponse,
  SessionInfo,
  BridgeEvents,
  BridgeEventType,
  ChannelProvider,
  OrchestratorClient,
  MemoryClient,
} from './types.js';

// Errors
export {
  ErrorCode,
  classifyError,
  getUserMessage,
  createErrorResponse,
  logError,
  withRetry,
} from './errors.js';
export type { GatewayError, ErrorLogEntry, RetryConfig } from './errors.js';

// Adapters
export { MockChannelProvider } from './adapters/base.js';
export type { ChannelAdapter } from './adapters/base.js';

// Channel Adapters
export {
  TelegramAdapter,
  createTelegramAdapter,
  createTelegramAdapterFromEnv,
  type TelegramConfig,
  type TelegramMessage,
  type ParsedTelegramMessage,
} from './adapters/telegram.js';

export {
  DiscordAdapter,
  createDiscordAdapter,
  createDiscordAdapterFromEnv,
  type DiscordConfig,
  type ParsedDiscordMessage,
} from './adapters/discord.js';

export {
  WebhookAdapter,
  createWebhookAdapter,
  createWebhookAdapterFromEnv,
  type WebhookConfig,
  type WebhookPayload,
  type ParsedWebhookMessage,
  type SignatureVerificationResult,
} from './adapters/webhook.js';

// Re-export types for adapters
export type {
  GatewayBridge as GatewayBridgeInterface,
  ChannelAdapter as ChannelAdapterInterface,
  OutgoingMessage,
  MessageAttachment,
} from './types.js';
