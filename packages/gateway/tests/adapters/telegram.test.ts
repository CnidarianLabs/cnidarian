import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  TelegramAdapter,
  createTelegramAdapter,
  type TelegramConfig,
  type TelegramMessage,
} from '../../src/adapters/telegram.js';
import type { GatewayBridge, IncomingMessage, OutgoingMessage } from '../../src/types.js';

// Mock Telegraf
vi.mock('telegraf', () => {
  const mockBot = {
    on: vi.fn(),
    launch: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
    telegram: {
      sendMessage: vi.fn().mockResolvedValue({ message_id: 123 }),
      sendPhoto: vi.fn().mockResolvedValue({ message_id: 124 }),
      sendDocument: vi.fn().mockResolvedValue({ message_id: 125 }),
    },
  };

  return {
    Telegraf: vi.fn(() => mockBot),
  };
});

// Mock bridge
function createMockBridge(): GatewayBridge & {
  processMessage: ReturnType<typeof vi.fn>;
} {
  return {
    processMessage: vi.fn().mockResolvedValue({
      content: 'Hello from the agent!',
      metadata: {},
    }),
    start: vi.fn(),
    stop: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  };
}

describe('TelegramAdapter', () => {
  let adapter: TelegramAdapter;
  let bridge: ReturnType<typeof createMockBridge>;
  let config: TelegramConfig;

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

  describe('createTelegramAdapter', () => {
    it('creates adapter with required config', () => {
      adapter = createTelegramAdapter(config, bridge);
      expect(adapter).toBeDefined();
      expect(adapter.name).toBe('telegram');
    });

    it('throws error for missing bot token', () => {
      expect(() => createTelegramAdapter({ botToken: '' }, bridge)).toThrow(
        'Bot token is required'
      );
    });
  });

  describe('Message Parsing', () => {
    it('parses text message correctly', () => {
      adapter = createTelegramAdapter(config, bridge);

      const telegramMessage: TelegramMessage = {
        message_id: 1,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 12345, type: 'private' },
        from: { id: 67890, is_bot: false, first_name: 'John' },
        text: 'Hello, bot!',
      };

      const parsed = adapter.parseMessage(telegramMessage);

      expect(parsed.channel).toBe('telegram');
      expect(parsed.channelUserId).toBe('67890');
      expect(parsed.channelChatId).toBe('12345');
      expect(parsed.content).toBe('Hello, bot!');
      expect(parsed.metadata?.firstName).toBe('John');
    });

    it('parses message with username', () => {
      adapter = createTelegramAdapter(config, bridge);

      const telegramMessage: TelegramMessage = {
        message_id: 2,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 12345, type: 'private' },
        from: {
          id: 67890,
          is_bot: false,
          first_name: 'John',
          last_name: 'Doe',
          username: 'johndoe',
        },
        text: 'Test message',
      };

      const parsed = adapter.parseMessage(telegramMessage);

      expect(parsed.metadata?.username).toBe('johndoe');
      expect(parsed.metadata?.lastName).toBe('Doe');
    });

    it('parses group chat message', () => {
      adapter = createTelegramAdapter(config, bridge);

      const telegramMessage: TelegramMessage = {
        message_id: 3,
        date: Math.floor(Date.now() / 1000),
        chat: {
          id: -100123456,
          type: 'supergroup',
          title: 'Test Group',
        },
        from: { id: 67890, is_bot: false, first_name: 'Alice' },
        text: '@bot help me',
      };

      const parsed = adapter.parseMessage(telegramMessage);

      expect(parsed.channelChatId).toBe('-100123456');
      expect(parsed.metadata?.chatType).toBe('supergroup');
      expect(parsed.metadata?.chatTitle).toBe('Test Group');
    });

    it('handles message with photo', () => {
      adapter = createTelegramAdapter(config, bridge);

      const telegramMessage: TelegramMessage = {
        message_id: 4,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 12345, type: 'private' },
        from: { id: 67890, is_bot: false, first_name: 'User' },
        photo: [
          { file_id: 'small', file_unique_id: 's1', width: 100, height: 100 },
          { file_id: 'large', file_unique_id: 'l1', width: 800, height: 600 },
        ],
        caption: 'Check out this photo!',
      };

      const parsed = adapter.parseMessage(telegramMessage);

      expect(parsed.content).toBe('Check out this photo!');
      expect(parsed.attachments).toHaveLength(1);
      expect(parsed.attachments?.[0].type).toBe('photo');
      expect(parsed.attachments?.[0].fileId).toBe('large'); // Should pick largest
    });

    it('handles message with document', () => {
      adapter = createTelegramAdapter(config, bridge);

      const telegramMessage: TelegramMessage = {
        message_id: 5,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 12345, type: 'private' },
        from: { id: 67890, is_bot: false, first_name: 'User' },
        document: {
          file_id: 'doc123',
          file_unique_id: 'doc_unique',
          file_name: 'report.pdf',
          mime_type: 'application/pdf',
          file_size: 1024000,
        },
      };

      const parsed = adapter.parseMessage(telegramMessage);

      expect(parsed.attachments).toHaveLength(1);
      expect(parsed.attachments?.[0].type).toBe('document');
      expect(parsed.attachments?.[0].fileName).toBe('report.pdf');
      expect(parsed.attachments?.[0].mimeType).toBe('application/pdf');
    });

    it('handles reply message', () => {
      adapter = createTelegramAdapter(config, bridge);

      const telegramMessage: TelegramMessage = {
        message_id: 6,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 12345, type: 'private' },
        from: { id: 67890, is_bot: false, first_name: 'User' },
        text: 'This is a reply',
        reply_to_message: {
          message_id: 5,
          date: Math.floor(Date.now() / 1000) - 60,
          chat: { id: 12345, type: 'private' },
          text: 'Original message',
        },
      };

      const parsed = adapter.parseMessage(telegramMessage);

      expect(parsed.metadata?.replyToMessageId).toBe(5);
    });
  });

  describe('Message Sending', () => {
    it('sends text response', async () => {
      adapter = createTelegramAdapter(config, bridge);
      await adapter.start();

      const { Telegraf } = await import('telegraf');
      const mockBot = new Telegraf('test');

      await adapter.sendMessage({
        channelChatId: '12345',
        content: 'Hello from bot!',
      });

      expect(mockBot.telegram.sendMessage).toHaveBeenCalledWith(
        '12345',
        'Hello from bot!',
        expect.any(Object)
      );
    });

    it('sends message with markdown formatting', async () => {
      adapter = createTelegramAdapter(config, bridge);
      await adapter.start();

      const { Telegraf } = await import('telegraf');
      const mockBot = new Telegraf('test');

      await adapter.sendMessage({
        channelChatId: '12345',
        content: '*Bold* and _italic_',
        metadata: { parseMode: 'MarkdownV2' },
      });

      expect(mockBot.telegram.sendMessage).toHaveBeenCalledWith(
        '12345',
        '*Bold* and _italic_',
        expect.objectContaining({ parse_mode: 'MarkdownV2' })
      );
    });

    it('sends reply to specific message', async () => {
      adapter = createTelegramAdapter(config, bridge);
      await adapter.start();

      const { Telegraf } = await import('telegraf');
      const mockBot = new Telegraf('test');

      await adapter.sendMessage({
        channelChatId: '12345',
        content: 'Reply message',
        metadata: { replyToMessageId: 100 },
      });

      expect(mockBot.telegram.sendMessage).toHaveBeenCalledWith(
        '12345',
        'Reply message',
        expect.objectContaining({
          reply_parameters: { message_id: 100 },
        })
      );
    });
  });

  describe('Lifecycle', () => {
    it('starts and stops cleanly', async () => {
      adapter = createTelegramAdapter(config, bridge);

      await adapter.start();
      expect(adapter.isRunning).toBe(true);

      await adapter.stop();
      expect(adapter.isRunning).toBe(false);
    });

    it('handles multiple start calls gracefully', async () => {
      adapter = createTelegramAdapter(config, bridge);

      await adapter.start();
      await adapter.start(); // Should not throw

      expect(adapter.isRunning).toBe(true);
    });

    it('handles stop when not started', async () => {
      adapter = createTelegramAdapter(config, bridge);

      await adapter.stop(); // Should not throw
      expect(adapter.isRunning).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('handles message processing errors', async () => {
      bridge.processMessage.mockRejectedValueOnce(new Error('Processing failed'));
      adapter = createTelegramAdapter(config, bridge);

      // Simulate receiving a message that fails to process
      const telegramMessage: TelegramMessage = {
        message_id: 10,
        date: Math.floor(Date.now() / 1000),
        chat: { id: 12345, type: 'private' },
        from: { id: 67890, is_bot: false, first_name: 'User' },
        text: 'Trigger error',
      };

      // This should not throw, but log the error
      const result = await adapter.handleIncomingMessage(telegramMessage);
      expect(result).toBeNull(); // Or appropriate error response
    });

    it('handles send message errors', async () => {
      adapter = createTelegramAdapter(config, bridge);
      await adapter.start();

      const { Telegraf } = await import('telegraf');
      const mockBot = new Telegraf('test');
      (mockBot.telegram.sendMessage as any).mockRejectedValueOnce(
        new Error('Send failed')
      );

      await expect(
        adapter.sendMessage({
          channelChatId: '12345',
          content: 'Test',
        })
      ).rejects.toThrow('Send failed');
    });
  });
});
