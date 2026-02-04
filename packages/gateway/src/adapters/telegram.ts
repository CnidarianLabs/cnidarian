import { Telegraf, Context } from 'telegraf';
import type {
  ChannelAdapter,
  GatewayBridge,
  IncomingMessage,
  OutgoingMessage,
  MessageAttachment,
} from '../types.js';

/**
 * Telegram adapter configuration
 */
export interface TelegramConfig {
  /** Bot token from @BotFather */
  botToken: string;
  /** Optional webhook URL (for production) */
  webhookUrl?: string;
  /** Optional webhook secret */
  webhookSecret?: string;
}

/**
 * Telegram message structure (simplified)
 */
export interface TelegramMessage {
  message_id: number;
  date: number;
  chat: {
    id: number;
    type: 'private' | 'group' | 'supergroup' | 'channel';
    title?: string;
  };
  from?: {
    id: number;
    is_bot: boolean;
    first_name: string;
    last_name?: string;
    username?: string;
  };
  text?: string;
  caption?: string;
  photo?: Array<{
    file_id: string;
    file_unique_id: string;
    width: number;
    height: number;
  }>;
  document?: {
    file_id: string;
    file_unique_id: string;
    file_name?: string;
    mime_type?: string;
    file_size?: number;
  };
  reply_to_message?: TelegramMessage;
}

/**
 * Parsed incoming message from Telegram
 */
export interface ParsedTelegramMessage extends IncomingMessage {
  channelUserId: string;
  channelChatId: string;
  content: string;
  attachments?: MessageAttachment[];
  metadata?: {
    firstName?: string;
    lastName?: string;
    username?: string;
    chatType?: string;
    chatTitle?: string;
    replyToMessageId?: number;
    [key: string]: unknown;
  };
}

/**
 * Telegram channel adapter
 */
export class TelegramAdapter implements ChannelAdapter {
  readonly name = 'telegram';
  private bot: Telegraf;
  private bridge: GatewayBridge;
  private _isRunning = false;

  constructor(config: TelegramConfig, bridge: GatewayBridge) {
    if (!config.botToken) {
      throw new Error('Bot token is required');
    }

    this.bot = new Telegraf(config.botToken);
    this.bridge = bridge;
    this.setupHandlers();
  }

  get isRunning(): boolean {
    return this._isRunning;
  }

  /**
   * Parse a Telegram message into our standard format
   */
  parseMessage(msg: TelegramMessage): ParsedTelegramMessage {
    const attachments: MessageAttachment[] = [];

    // Handle photo (pick largest)
    if (msg.photo && msg.photo.length > 0) {
      const largestPhoto = msg.photo.reduce((prev, curr) =>
        curr.width * curr.height > prev.width * prev.height ? curr : prev
      );
      attachments.push({
        type: 'photo',
        fileId: largestPhoto.file_id,
      });
    }

    // Handle document
    if (msg.document) {
      attachments.push({
        type: 'document',
        fileId: msg.document.file_id,
        fileName: msg.document.file_name,
        mimeType: msg.document.mime_type,
        fileSize: msg.document.file_size,
      });
    }

    return {
      id: `tg-${msg.message_id}`,
      channel: 'telegram',
      userId: msg.from?.id.toString() || 'unknown',
      channelUserId: msg.from?.id.toString() || 'unknown',
      channelChatId: msg.chat.id.toString(),
      text: msg.text || msg.caption || '',
      content: msg.text || msg.caption || '',
      username: msg.from?.username,
      timestamp: new Date(msg.date * 1000),
      attachments: attachments.length > 0 ? attachments : undefined,
      metadata: {
        firstName: msg.from?.first_name,
        lastName: msg.from?.last_name,
        username: msg.from?.username,
        chatType: msg.chat.type,
        chatTitle: msg.chat.title,
        replyToMessageId: msg.reply_to_message?.message_id,
      },
    };
  }

  /**
   * Set up message handlers
   */
  private setupHandlers(): void {
    // Handle all message types
    this.bot.on('message', async (ctx: Context) => {
      try {
        const msg = ctx.message as TelegramMessage;
        await this.handleIncomingMessage(msg);
      } catch (error) {
        console.error('Error handling Telegram message:', error);
      }
    });
  }

  /**
   * Handle an incoming message
   */
  async handleIncomingMessage(
    msg: TelegramMessage
  ): Promise<{ messageId: number } | null> {
    try {
      const parsed = this.parseMessage(msg);

      // Skip bot messages
      if (msg.from?.is_bot) {
        return null;
      }

      // Process through bridge
      const response = await this.bridge.processMessage(parsed);

      // Send response back
      if (response.text) {
        const result = await this.bot.telegram.sendMessage(
          msg.chat.id,
          response.text,
          {
            reply_parameters: msg.message_id
              ? { message_id: msg.message_id }
              : undefined,
          }
        );
        return { messageId: result.message_id };
      }

      return null;
    } catch (error) {
      console.error('Error processing Telegram message:', error);
      return null;
    }
  }

  /**
   * Send a message to a chat
   */
  async sendMessage(message: OutgoingMessage): Promise<void> {
    const options: Record<string, unknown> = {};

    // Handle parse mode
    if (message.metadata?.parseMode) {
      options.parse_mode = message.metadata.parseMode;
    }

    // Handle reply
    if (message.metadata?.replyToMessageId) {
      options.reply_parameters = {
        message_id: message.metadata.replyToMessageId,
      };
    }

    await this.bot.telegram.sendMessage(
      message.channelChatId,
      message.content,
      options
    );
  }

  /**
   * Start the adapter
   */
  async start(): Promise<void> {
    if (this._isRunning) {
      return;
    }

    await this.bot.launch();
    this._isRunning = true;
    console.log('Telegram adapter started');
  }

  /**
   * Stop the adapter
   */
  async stop(): Promise<void> {
    if (!this._isRunning) {
      return;
    }

    this.bot.stop();
    this._isRunning = false;
    console.log('Telegram adapter stopped');
  }
}

/**
 * Create a Telegram adapter instance
 */
export function createTelegramAdapter(
  config: TelegramConfig,
  bridge: GatewayBridge
): TelegramAdapter {
  return new TelegramAdapter(config, bridge);
}

/**
 * Create a Telegram adapter from environment variables
 */
export function createTelegramAdapterFromEnv(
  bridge: GatewayBridge
): TelegramAdapter | null {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  if (!botToken) {
    console.warn('TELEGRAM_BOT_TOKEN not set, Telegram adapter disabled');
    return null;
  }

  return createTelegramAdapter(
    {
      botToken,
      webhookUrl: process.env.TELEGRAM_WEBHOOK_URL,
      webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET,
    },
    bridge
  );
}
