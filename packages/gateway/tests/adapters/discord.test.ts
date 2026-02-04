import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  DiscordAdapter,
  createDiscordAdapter,
  type DiscordConfig,
} from '../../src/adapters/discord.js';
import type { GatewayBridge, IncomingMessage, OutgoingMessage } from '../../src/types.js';

// Mock discord.js
const mockClient = {
  on: vi.fn(),
  once: vi.fn(),
  login: vi.fn().mockResolvedValue('token'),
  destroy: vi.fn().mockResolvedValue(undefined),
  isReady: vi.fn().mockReturnValue(true),
  user: { tag: 'TestBot#1234', id: 'bot-id' },
  channels: {
    fetch: vi.fn().mockResolvedValue({
      send: vi.fn().mockResolvedValue({ id: 'msg-123' }),
      isTextBased: () => true,
    }),
  },
};

vi.mock('discord.js', () => ({
  Client: vi.fn(() => mockClient),
  GatewayIntentBits: {
    Guilds: 1,
    GuildMessages: 2,
    MessageContent: 4,
    DirectMessages: 8,
  },
  Partials: {
    Channel: 0,
    Message: 1,
  },
}));

// Mock bridge
function createMockBridge(): GatewayBridge & {
  processMessage: ReturnType<typeof vi.fn>;
} {
  return {
    processMessage: vi.fn().mockResolvedValue({
      text: 'Hello from the agent!',
      metadata: {},
    }),
    start: vi.fn(),
    stop: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  };
}

describe('DiscordAdapter', () => {
  let adapter: DiscordAdapter;
  let bridge: ReturnType<typeof createMockBridge>;
  let config: DiscordConfig;

  beforeEach(() => {
    vi.clearAllMocks();
    bridge = createMockBridge();
    config = {
      botToken: 'test-bot-token',
    };
  });

  afterEach(async () => {
    if (adapter) {
      await adapter.stop();
    }
  });

  describe('createDiscordAdapter', () => {
    it('creates adapter with required config', () => {
      adapter = createDiscordAdapter(config, bridge);
      expect(adapter).toBeDefined();
      expect(adapter.name).toBe('discord');
    });

    it('throws error for missing bot token', () => {
      expect(() => createDiscordAdapter({ botToken: '' }, bridge)).toThrow(
        'Bot token is required'
      );
    });
  });

  describe('Message Parsing', () => {
    it('parses text message correctly', () => {
      adapter = createDiscordAdapter(config, bridge);

      const discordMessage = {
        id: '123456789',
        content: 'Hello, bot!',
        author: {
          id: 'user-123',
          username: 'TestUser',
          discriminator: '1234',
          bot: false,
        },
        channel: {
          id: 'channel-456',
          type: 0, // GUILD_TEXT
        },
        guild: {
          id: 'guild-789',
          name: 'Test Server',
        },
        createdTimestamp: Date.now(),
      };

      const parsed = adapter.parseMessage(discordMessage as any);

      expect(parsed.channel).toBe('discord');
      expect(parsed.channelUserId).toBe('user-123');
      expect(parsed.channelChatId).toBe('channel-456');
      expect(parsed.content).toBe('Hello, bot!');
      expect(parsed.metadata?.username).toBe('TestUser');
    });

    it('parses DM message', () => {
      adapter = createDiscordAdapter(config, bridge);

      const dmMessage = {
        id: '123456789',
        content: 'Private message',
        author: {
          id: 'user-123',
          username: 'TestUser',
          discriminator: '1234',
          bot: false,
        },
        channel: {
          id: 'dm-channel-456',
          type: 1, // DM
        },
        guild: null,
        createdTimestamp: Date.now(),
      };

      const parsed = adapter.parseMessage(dmMessage as any);

      expect(parsed.metadata?.channelType).toBe('dm');
      expect(parsed.metadata?.guildId).toBeUndefined();
    });

    it('handles message with attachments', () => {
      adapter = createDiscordAdapter(config, bridge);

      const messageWithAttachment = {
        id: '123456789',
        content: 'Check this out',
        author: {
          id: 'user-123',
          username: 'TestUser',
          discriminator: '1234',
          bot: false,
        },
        channel: {
          id: 'channel-456',
          type: 0,
        },
        guild: {
          id: 'guild-789',
          name: 'Test Server',
        },
        attachments: new Map([
          [
            'att-1',
            {
              id: 'att-1',
              url: 'https://cdn.discord.com/file.png',
              name: 'image.png',
              contentType: 'image/png',
              size: 1024,
            },
          ],
        ]),
        createdTimestamp: Date.now(),
      };

      const parsed = adapter.parseMessage(messageWithAttachment as any);

      expect(parsed.attachments).toHaveLength(1);
      expect(parsed.attachments?.[0].type).toBe('photo');
      expect(parsed.attachments?.[0].url).toBe(
        'https://cdn.discord.com/file.png'
      );
    });

    it('handles reply message', () => {
      adapter = createDiscordAdapter(config, bridge);

      const replyMessage = {
        id: '123456789',
        content: 'This is a reply',
        author: {
          id: 'user-123',
          username: 'TestUser',
          discriminator: '1234',
          bot: false,
        },
        channel: {
          id: 'channel-456',
          type: 0,
        },
        guild: {
          id: 'guild-789',
          name: 'Test Server',
        },
        reference: {
          messageId: 'original-msg-id',
        },
        createdTimestamp: Date.now(),
      };

      const parsed = adapter.parseMessage(replyMessage as any);

      expect(parsed.metadata?.replyToMessageId).toBe('original-msg-id');
    });
  });

  describe('Message Sending', () => {
    it('sends text message to channel', async () => {
      adapter = createDiscordAdapter(config, bridge);
      await adapter.start();

      await adapter.sendMessage({
        channelChatId: 'channel-456',
        content: 'Hello from bot!',
      });

      expect(mockClient.channels.fetch).toHaveBeenCalledWith('channel-456');
    });

    it('handles reply message', async () => {
      adapter = createDiscordAdapter(config, bridge);
      await adapter.start();

      const mockChannel = {
        send: vi.fn().mockResolvedValue({ id: 'new-msg' }),
        isTextBased: () => true,
      };
      mockClient.channels.fetch.mockResolvedValueOnce(mockChannel);

      await adapter.sendMessage({
        channelChatId: 'channel-456',
        content: 'Reply message',
        metadata: { replyToMessageId: 'original-msg' },
      });

      expect(mockChannel.send).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'Reply message',
          reply: { messageReference: 'original-msg' },
        })
      );
    });
  });

  describe('Lifecycle', () => {
    it('starts and stops cleanly', async () => {
      adapter = createDiscordAdapter(config, bridge);

      await adapter.start();
      expect(adapter.isRunning).toBe(true);

      await adapter.stop();
      expect(adapter.isRunning).toBe(false);
    });

    it('handles multiple start calls gracefully', async () => {
      adapter = createDiscordAdapter(config, bridge);

      await adapter.start();
      await adapter.start(); // Should not throw

      expect(adapter.isRunning).toBe(true);
    });

    it('handles stop when not started', async () => {
      adapter = createDiscordAdapter(config, bridge);

      await adapter.stop(); // Should not throw
      expect(adapter.isRunning).toBe(false);
    });
  });

  describe('Bot Message Filtering', () => {
    it('ignores messages from bots', () => {
      adapter = createDiscordAdapter(config, bridge);

      const botMessage = {
        id: '123456789',
        content: 'Bot message',
        author: {
          id: 'other-bot',
          username: 'OtherBot',
          discriminator: '0000',
          bot: true,
        },
        channel: {
          id: 'channel-456',
          type: 0,
        },
        guild: {
          id: 'guild-789',
          name: 'Test Server',
        },
        createdTimestamp: Date.now(),
      };

      const shouldProcess = adapter.shouldProcessMessage(botMessage as any);
      expect(shouldProcess).toBe(false);
    });

    it('processes messages from real users', () => {
      adapter = createDiscordAdapter(config, bridge);

      const userMessage = {
        id: '123456789',
        content: 'User message',
        author: {
          id: 'user-123',
          username: 'RealUser',
          discriminator: '1234',
          bot: false,
        },
        channel: {
          id: 'channel-456',
          type: 0,
        },
        guild: {
          id: 'guild-789',
          name: 'Test Server',
        },
        createdTimestamp: Date.now(),
      };

      const shouldProcess = adapter.shouldProcessMessage(userMessage as any);
      expect(shouldProcess).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('handles message processing errors', async () => {
      bridge.processMessage.mockRejectedValueOnce(
        new Error('Processing failed')
      );
      adapter = createDiscordAdapter(config, bridge);

      const message = {
        id: '123456789',
        content: 'Trigger error',
        author: {
          id: 'user-123',
          username: 'TestUser',
          discriminator: '1234',
          bot: false,
        },
        channel: {
          id: 'channel-456',
          type: 0,
          send: vi.fn(),
        },
        guild: {
          id: 'guild-789',
          name: 'Test Server',
        },
        createdTimestamp: Date.now(),
      };

      // Should not throw
      const result = await adapter.handleIncomingMessage(message as any);
      expect(result).toBeNull();
    });
  });
});
