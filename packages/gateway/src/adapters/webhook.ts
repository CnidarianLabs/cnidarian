import type {
  ChannelAdapter,
  GatewayBridge,
  IncomingMessage,
  OutgoingMessage,
} from '../types.js';
import * as crypto from 'crypto';

/**
 * Webhook adapter configuration
 */
export interface WebhookConfig {
  /** Secret for signature verification (optional) */
  secret?: string;
  /** Signature header name (default: 'x-signature-256') */
  signatureHeader?: string;
  /** Hash algorithm (default: 'sha256') */
  hashAlgorithm?: string;
  /** Custom header for extracting user ID */
  userIdHeader?: string;
  /** Custom header for extracting chat/channel ID */
  chatIdHeader?: string;
}

/**
 * Webhook payload structure
 */
export interface WebhookPayload {
  /** Message ID (optional, will generate if not provided) */
  id?: string;
  /** User ID */
  userId?: string;
  /** Chat/channel ID */
  chatId?: string;
  /** Message text content */
  text?: string;
  /** Message content (alias for text) */
  content?: string;
  /** Username (optional) */
  username?: string;
  /** Timestamp (optional, defaults to now) */
  timestamp?: string | number;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Parsed webhook message
 */
export interface ParsedWebhookMessage extends IncomingMessage {
  channelUserId: string;
  channelChatId: string;
  content: string;
  metadata?: Record<string, unknown>;
}

/**
 * Signature verification result
 */
export interface SignatureVerificationResult {
  valid: boolean;
  error?: string;
}

/**
 * Webhook channel adapter
 *
 * Receives messages via HTTP webhooks with optional signature verification.
 */
export class WebhookAdapter implements ChannelAdapter {
  readonly name = 'webhook';
  private bridge: GatewayBridge;
  private config: WebhookConfig;
  private _isRunning = false;

  constructor(config: WebhookConfig, bridge: GatewayBridge) {
    this.config = {
      signatureHeader: 'x-signature-256',
      hashAlgorithm: 'sha256',
      userIdHeader: 'x-user-id',
      chatIdHeader: 'x-chat-id',
      ...config,
    };
    this.bridge = bridge;
  }

  get isRunning(): boolean {
    return this._isRunning;
  }

  /**
   * Verify webhook signature
   */
  verifySignature(
    payload: string,
    signature: string | undefined
  ): SignatureVerificationResult {
    // If no secret configured, skip verification
    if (!this.config.secret) {
      return { valid: true };
    }

    // If secret configured but no signature provided
    if (!signature) {
      return { valid: false, error: 'Missing signature' };
    }

    try {
      const hmac = crypto.createHmac(
        this.config.hashAlgorithm || 'sha256',
        this.config.secret
      );
      hmac.update(payload);
      const expectedSignature = hmac.digest('hex');

      // Handle 'sha256=' prefix commonly used in webhooks
      const cleanSignature = signature.replace(/^sha256=/, '');

      const isValid = crypto.timingSafeEqual(
        Buffer.from(cleanSignature, 'hex'),
        Buffer.from(expectedSignature, 'hex')
      );

      return { valid: isValid, error: isValid ? undefined : 'Invalid signature' };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Signature verification failed',
      };
    }
  }

  /**
   * Parse webhook payload into standard message format
   */
  parseMessage(
    payload: WebhookPayload,
    headers?: Record<string, string | undefined>
  ): ParsedWebhookMessage {
    const userId =
      payload.userId ||
      (headers && this.config.userIdHeader
        ? headers[this.config.userIdHeader.toLowerCase()]
        : undefined) ||
      'anonymous';

    const chatId =
      payload.chatId ||
      (headers && this.config.chatIdHeader
        ? headers[this.config.chatIdHeader.toLowerCase()]
        : undefined) ||
      userId; // Default to userId if no chatId

    const text = payload.text || payload.content || '';
    const messageId =
      payload.id || `wh-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    let timestamp: Date;
    if (payload.timestamp) {
      timestamp =
        typeof payload.timestamp === 'string'
          ? new Date(payload.timestamp)
          : new Date(payload.timestamp);
    } else {
      timestamp = new Date();
    }

    return {
      id: messageId,
      channel: 'webhook',
      userId,
      channelUserId: userId,
      channelChatId: chatId,
      text,
      content: text,
      username: payload.username,
      timestamp,
      metadata: payload.metadata,
    };
  }

  /**
   * Handle an incoming webhook request
   */
  async handleWebhook(
    payload: WebhookPayload,
    headers?: Record<string, string | undefined>,
    rawBody?: string
  ): Promise<{
    success: boolean;
    response?: { text: string; metadata?: Record<string, unknown> };
    error?: string;
  }> {
    // Verify signature if secret is configured
    if (this.config.secret && rawBody) {
      const signatureHeader = this.config.signatureHeader?.toLowerCase() || 'x-signature-256';
      const signature = headers?.[signatureHeader];

      const verification = this.verifySignature(rawBody, signature);
      if (!verification.valid) {
        return { success: false, error: verification.error };
      }
    }

    try {
      const parsed = this.parseMessage(payload, headers);
      const response = await this.bridge.processMessage(parsed);

      return {
        success: true,
        response: {
          text: response.text,
          metadata: response.metadata,
        },
      };
    } catch (error) {
      console.error('Error processing webhook:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Processing failed',
      };
    }
  }

  /**
   * Send a message (not typically used for webhook adapter)
   */
  async sendMessage(_message: OutgoingMessage): Promise<void> {
    // Webhook adapter is primarily inbound-only
    // Outbound messages would require a callback URL which varies by use case
    console.warn('WebhookAdapter.sendMessage: Webhook adapter does not support outbound messages');
  }

  /**
   * Start the adapter
   */
  async start(): Promise<void> {
    if (this._isRunning) {
      return;
    }

    this._isRunning = true;
    console.log('Webhook adapter started');
  }

  /**
   * Stop the adapter
   */
  async stop(): Promise<void> {
    if (!this._isRunning) {
      return;
    }

    this._isRunning = false;
    console.log('Webhook adapter stopped');
  }
}

/**
 * Create a webhook adapter instance
 */
export function createWebhookAdapter(
  config: WebhookConfig,
  bridge: GatewayBridge
): WebhookAdapter {
  return new WebhookAdapter(config, bridge);
}

/**
 * Create a webhook adapter from environment variables
 */
export function createWebhookAdapterFromEnv(
  bridge: GatewayBridge
): WebhookAdapter {
  return createWebhookAdapter(
    {
      secret: process.env.WEBHOOK_SECRET,
      signatureHeader: process.env.WEBHOOK_SIGNATURE_HEADER || 'x-signature-256',
      hashAlgorithm: process.env.WEBHOOK_HASH_ALGORITHM || 'sha256',
      userIdHeader: process.env.WEBHOOK_USER_ID_HEADER || 'x-user-id',
      chatIdHeader: process.env.WEBHOOK_CHAT_ID_HEADER || 'x-chat-id',
    },
    bridge
  );
}
