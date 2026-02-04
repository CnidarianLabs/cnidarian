// Telegram adapter
export {
  TelegramAdapter,
  createTelegramAdapter,
  createTelegramAdapterFromEnv,
  type TelegramConfig,
  type TelegramMessage,
  type ParsedTelegramMessage,
} from './telegram.js';

// Discord adapter
export {
  DiscordAdapter,
  createDiscordAdapter,
  createDiscordAdapterFromEnv,
  type DiscordConfig,
  type ParsedDiscordMessage,
} from './discord.js';

// Webhook adapter
export {
  WebhookAdapter,
  createWebhookAdapter,
  createWebhookAdapterFromEnv,
  type WebhookConfig,
  type WebhookPayload,
  type ParsedWebhookMessage,
  type SignatureVerificationResult,
} from './webhook.js';
