import {
  Client,
  GatewayIntentBits,
  Partials,
  Message as DiscordMessage,
  TextChannel,
} from 'discord.js';
import type {
  ChannelAdapter,
  GatewayBridge,
  IncomingMessage,
  OutgoingMessage,
  MessageAttachment,
} from '../types.js';

/**
 * Discord adapter configuration
 */
export interface DiscordConfig {
  /** Bot token from Discord Developer Portal */
  botToken: string;
  /** Guild IDs to limit bot to (optional) */
  guildIds?: string[];
  /** Channel IDs to limit bot to (optional) */
  channelIds?: string[];
}

/**
 * Parsed incoming message from Discord
 */
export interface ParsedDiscordMessage extends IncomingMessage {
  channelUserId: string;
  channelChatId: string;
  content: string;
  attachments?: MessageAttachment[];
  metadata?: {
    username?: string;
    discriminator?: string;
    guildId?: string;
    guildName?: string;
    channelType?: string;
    replyToMessageId?: string;
    [key: string]: unknown;
  };
}

/**
 * Discord channel adapter
 */
export class DiscordAdapter implements ChannelAdapter {
  readonly name = 'discord';
  private client: Client;
  private bridge: GatewayBridge;
  private config: DiscordConfig;
  private _isRunning = false;

  constructor(config: DiscordConfig, bridge: GatewayBridge) {
    if (!config.botToken) {
      throw new Error('Bot token is required');
    }

    this.config = config;
    this.bridge = bridge;
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
      ],
      partials: [Partials.Channel, Partials.Message],
    });

    this.setupHandlers();
  }

  get isRunning(): boolean {
    return this._isRunning;
  }

  /**
   * Parse a Discord message into our standard format
   */
  parseMessage(msg: DiscordMessage): ParsedDiscordMessage {
    const attachments: MessageAttachment[] = [];

    // Handle attachments
    if (msg.attachments && msg.attachments.size > 0) {
      for (const [, attachment] of msg.attachments) {
        const contentType = attachment.contentType || '';
        let type: MessageAttachment['type'] = 'document';

        if (contentType.startsWith('image/')) {
          type = 'photo';
        } else if (contentType.startsWith('video/')) {
          type = 'video';
        } else if (contentType.startsWith('audio/')) {
          type = 'audio';
        }

        attachments.push({
          type,
          url: attachment.url,
          fileName: attachment.name || undefined,
          mimeType: attachment.contentType || undefined,
          fileSize: attachment.size,
        });
      }
    }

    // Determine channel type
    let channelType = 'unknown';
    switch (msg.channel.type) {
      case 0:
        channelType = 'text';
        break;
      case 1:
        channelType = 'dm';
        break;
      case 2:
        channelType = 'voice';
        break;
      case 5:
        channelType = 'announcement';
        break;
      case 10:
      case 11:
      case 12:
        channelType = 'thread';
        break;
      default:
        channelType = 'other';
    }

    return {
      id: `dc-${msg.id}`,
      channel: 'discord',
      userId: msg.author.id,
      channelUserId: msg.author.id,
      channelChatId: msg.channel.id,
      text: msg.content,
      content: msg.content,
      username: msg.author.username,
      timestamp: new Date(msg.createdTimestamp),
      attachments: attachments.length > 0 ? attachments : undefined,
      metadata: {
        username: msg.author.username,
        discriminator: msg.author.discriminator,
        guildId: msg.guild?.id,
        guildName: msg.guild?.name,
        channelType,
        replyToMessageId: msg.reference?.messageId,
      },
    };
  }

  /**
   * Check if a message should be processed
   */
  shouldProcessMessage(msg: DiscordMessage): boolean {
    // Ignore bot messages
    if (msg.author.bot) {
      return false;
    }

    // Filter by guild if configured
    if (this.config.guildIds && this.config.guildIds.length > 0) {
      if (!msg.guild || !this.config.guildIds.includes(msg.guild.id)) {
        return false;
      }
    }

    // Filter by channel if configured
    if (this.config.channelIds && this.config.channelIds.length > 0) {
      if (!this.config.channelIds.includes(msg.channel.id)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Set up message handlers
   */
  private setupHandlers(): void {
    this.client.on('messageCreate', async (msg: DiscordMessage) => {
      try {
        if (!this.shouldProcessMessage(msg)) {
          return;
        }

        await this.handleIncomingMessage(msg);
      } catch (error) {
        console.error('Error handling Discord message:', error);
      }
    });

    this.client.once('ready', () => {
      console.log(
        `Discord bot logged in as ${this.client.user?.tag}`
      );
    });
  }

  /**
   * Handle an incoming message
   */
  async handleIncomingMessage(
    msg: DiscordMessage
  ): Promise<{ messageId: string } | null> {
    try {
      const parsed = this.parseMessage(msg);

      // Process through bridge
      const response = await this.bridge.processMessage(parsed);

      // Send response back
      if (response.text) {
        const reply = await msg.reply(response.text);
        return { messageId: reply.id };
      }

      return null;
    } catch (error) {
      console.error('Error processing Discord message:', error);
      return null;
    }
  }

  /**
   * Send a message to a channel
   */
  async sendMessage(message: OutgoingMessage): Promise<void> {
    const channel = await this.client.channels.fetch(message.channelChatId);

    if (!channel || !channel.isTextBased()) {
      throw new Error(`Channel ${message.channelChatId} not found or not text-based`);
    }

    const textChannel = channel as TextChannel;
    const options: Record<string, unknown> = {
      content: message.content,
    };

    // Handle reply
    if (message.metadata?.replyToMessageId) {
      options.reply = {
        messageReference: message.metadata.replyToMessageId as string,
      };
    }

    await textChannel.send(options);
  }

  /**
   * Start the adapter
   */
  async start(): Promise<void> {
    if (this._isRunning) {
      return;
    }

    await this.client.login(this.config.botToken);
    this._isRunning = true;
    console.log('Discord adapter started');
  }

  /**
   * Stop the adapter
   */
  async stop(): Promise<void> {
    if (!this._isRunning) {
      return;
    }

    await this.client.destroy();
    this._isRunning = false;
    console.log('Discord adapter stopped');
  }
}

/**
 * Create a Discord adapter instance
 */
export function createDiscordAdapter(
  config: DiscordConfig,
  bridge: GatewayBridge
): DiscordAdapter {
  return new DiscordAdapter(config, bridge);
}

/**
 * Create a Discord adapter from environment variables
 */
export function createDiscordAdapterFromEnv(
  bridge: GatewayBridge
): DiscordAdapter | null {
  const botToken = process.env.DISCORD_BOT_TOKEN;

  if (!botToken) {
    console.warn('DISCORD_BOT_TOKEN not set, Discord adapter disabled');
    return null;
  }

  const guildIds = process.env.DISCORD_GUILD_IDS?.split(',').filter(Boolean);
  const channelIds = process.env.DISCORD_CHANNEL_IDS?.split(',').filter(Boolean);

  return createDiscordAdapter(
    {
      botToken,
      guildIds,
      channelIds,
    },
    bridge
  );
}
