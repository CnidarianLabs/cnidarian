/**
 * Tests for WhatsApp Business API Adapter
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  WhatsAppAdapter,
  MockWhatsAppHTTPClient,
  type WhatsAppConfig,
  type WhatsAppWebhookPayload,
  type WhatsAppMessage,
  type GatewayBridge,
} from '../../src/adapters/whatsapp.js';

function createMockBridge(): GatewayBridge {
  return {
    processMessage: vi.fn().mockResolvedValue({ content: 'Response from agent' }),
    registerAdapter: vi.fn(),
  } as unknown as GatewayBridge;
}

function createConfig(): WhatsAppConfig {
  return {
    accessToken: 'test-access-token',
    phoneNumberId: '123456789',
    verifyToken: 'test-verify-token',
    apiVersion: 'v18.0',
    baseUrl: 'https://graph.facebook.com',
  };
}

describe('WhatsApp Adapter', () => {
  let adapter: WhatsAppAdapter;
  let httpClient: MockWhatsAppHTTPClient;
  let mockBridge: GatewayBridge;

  beforeEach(() => {
    httpClient = new MockWhatsAppHTTPClient();
    adapter = new WhatsAppAdapter(createConfig(), httpClient);
    mockBridge = createMockBridge();
    adapter.setBridge(mockBridge);
  });

  describe('constructor', () => {
    it('creates adapter with config', () => {
      expect(adapter.name).toBe('whatsapp');
    });

    it('uses default API version', () => {
      const minimalAdapter = new WhatsAppAdapter({
        accessToken: 'token',
        phoneNumberId: '123',
        verifyToken: 'verify',
      }, httpClient);

      expect(minimalAdapter.name).toBe('whatsapp');
    });
  });

  describe('verifyWebhook', () => {
    it('returns challenge for valid verification', () => {
      const result = adapter.verifyWebhook('subscribe', 'test-verify-token', 'challenge123');

      expect(result).toBe('challenge123');
    });

    it('returns null for invalid mode', () => {
      const result = adapter.verifyWebhook('invalid', 'test-verify-token', 'challenge123');

      expect(result).toBeNull();
    });

    it('returns null for invalid token', () => {
      const result = adapter.verifyWebhook('subscribe', 'wrong-token', 'challenge123');

      expect(result).toBeNull();
    });
  });

  describe('parseIncomingMessage', () => {
    it('parses text message', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'text',
        text: { body: 'Hello from WhatsApp!' },
      };

      const contact = {
        profile: { name: 'John Doe' },
        wa_id: '1234567890',
      };

      const parsed = adapter.parseIncomingMessage(message, contact);

      expect(parsed?.content).toBe('Hello from WhatsApp!');
      expect(parsed?.channelUserId).toBe('1234567890');
      expect(parsed?.metadata?.contactName).toBe('John Doe');
      expect(parsed?.metadata?.messageType).toBe('text');
    });

    it('parses image message with caption', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'image',
        image: {
          id: 'media_id_123',
          mime_type: 'image/jpeg',
          caption: 'Check this out!',
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed?.content).toBe('Check this out!');
      expect(parsed?.attachments).toHaveLength(1);
      expect(parsed?.attachments?.[0].type).toBe('image');
      expect(parsed?.attachments?.[0].mediaId).toBe('media_id_123');
    });

    it('parses document message', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'document',
        document: {
          id: 'media_id_456',
          mime_type: 'application/pdf',
          filename: 'report.pdf',
          caption: 'Monthly report',
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed?.content).toBe('Monthly report');
      expect(parsed?.attachments).toHaveLength(1);
      expect(parsed?.attachments?.[0].type).toBe('file');
      expect(parsed?.attachments?.[0].filename).toBe('report.pdf');
    });

    it('parses location message', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'location',
        location: {
          latitude: 37.7749,
          longitude: -122.4194,
          name: 'San Francisco',
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed?.content).toContain('San Francisco');
      expect(parsed?.content).toContain('37.7749');
      expect(parsed?.content).toContain('-122.4194');
    });

    it('parses interactive button reply', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'interactive',
        interactive: {
          type: 'button_reply',
          button_reply: {
            id: 'btn_yes',
            title: 'Yes, proceed',
          },
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed?.content).toBe('Yes, proceed');
    });

    it('parses interactive list reply', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'interactive',
        interactive: {
          type: 'list_reply',
          list_reply: {
            id: 'option_1',
            title: 'Option 1',
            description: 'First option',
          },
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed?.content).toBe('Option 1');
    });

    it('returns null for reaction messages', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'reaction',
        reaction: {
          message_id: 'wamid.original',
          emoji: '👍',
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed).toBeNull();
    });

    it('includes context message ID', () => {
      const message: WhatsAppMessage = {
        from: '1234567890',
        id: 'wamid.abc123',
        timestamp: '1700000000',
        type: 'text',
        text: { body: 'Reply to previous' },
        context: {
          from: '1234567890',
          id: 'wamid.original',
        },
      };

      const parsed = adapter.parseIncomingMessage(message);

      expect(parsed?.metadata?.contextMessageId).toBe('wamid.original');
    });
  });

  describe('sendTextMessage', () => {
    it('sends text message', async () => {
      const result = await adapter.sendTextMessage('1234567890', 'Hello!');

      expect(result.messageId).toBeDefined();
      expect(httpClient.sentMessages).toHaveLength(1);
      expect(httpClient.sentMessages[0]).toEqual({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '1234567890',
        type: 'text',
        text: { body: 'Hello!', preview_url: true },
      });
    });
  });

  describe('sendImageMessage', () => {
    it('sends image with caption', async () => {
      await adapter.sendImageMessage(
        '1234567890',
        'https://example.com/image.jpg',
        'Check this!'
      );

      expect(httpClient.sentMessages[0]).toEqual({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '1234567890',
        type: 'image',
        image: {
          link: 'https://example.com/image.jpg',
          caption: 'Check this!',
        },
      });
    });

    it('sends image without caption', async () => {
      await adapter.sendImageMessage('1234567890', 'https://example.com/image.jpg');

      expect(httpClient.sentMessages[0].image).toEqual({
        link: 'https://example.com/image.jpg',
        caption: undefined,
      });
    });
  });

  describe('sendDocumentMessage', () => {
    it('sends document with filename', async () => {
      await adapter.sendDocumentMessage(
        '1234567890',
        'https://example.com/doc.pdf',
        'report.pdf',
        'Monthly report'
      );

      expect(httpClient.sentMessages[0]).toEqual({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '1234567890',
        type: 'document',
        document: {
          link: 'https://example.com/doc.pdf',
          caption: 'Monthly report',
          filename: 'report.pdf',
        },
      });
    });
  });

  describe('sendTemplateMessage', () => {
    it('sends template message', async () => {
      await adapter.sendTemplateMessage(
        '1234567890',
        'hello_world',
        'en_US'
      );

      expect(httpClient.sentMessages[0]).toEqual({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '1234567890',
        type: 'template',
        template: {
          name: 'hello_world',
          language: { code: 'en_US' },
          components: undefined,
        },
      });
    });

    it('sends template with components', async () => {
      await adapter.sendTemplateMessage(
        '1234567890',
        'order_update',
        'en_US',
        [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: '#12345' },
              { type: 'text', text: 'shipped' },
            ],
          },
        ]
      );

      expect(httpClient.sentMessages[0].template?.components).toHaveLength(1);
    });
  });

  describe('sendButtonMessage', () => {
    it('sends interactive button message', async () => {
      await adapter.sendButtonMessage(
        '1234567890',
        'Please select an option:',
        [
          { id: 'yes', title: 'Yes' },
          { id: 'no', title: 'No' },
        ],
        'Confirmation',
        'Choose wisely'
      );

      expect(httpClient.sentMessages[0]).toEqual({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: '1234567890',
        type: 'interactive',
        interactive: {
          type: 'button',
          header: { type: 'text', text: 'Confirmation' },
          body: { text: 'Please select an option:' },
          footer: { text: 'Choose wisely' },
          action: {
            buttons: [
              { type: 'reply', reply: { id: 'yes', title: 'Yes' } },
              { type: 'reply', reply: { id: 'no', title: 'No' } },
            ],
          },
        },
      });
    });

    it('limits buttons to 3', async () => {
      await adapter.sendButtonMessage(
        '1234567890',
        'Choose:',
        [
          { id: 'a', title: 'Option A' },
          { id: 'b', title: 'Option B' },
          { id: 'c', title: 'Option C' },
          { id: 'd', title: 'Option D' }, // Should be dropped
        ]
      );

      expect(httpClient.sentMessages[0].interactive?.action.buttons).toHaveLength(3);
    });

    it('truncates button titles to 20 chars', async () => {
      await adapter.sendButtonMessage(
        '1234567890',
        'Choose:',
        [{ id: 'long', title: 'This is a very long button title that exceeds the limit' }]
      );

      expect(httpClient.sentMessages[0].interactive?.action.buttons?.[0].reply.title.length).toBeLessThanOrEqual(20);
    });
  });

  describe('handleWebhook', () => {
    it('processes text message and sends response', async () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry_id',
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '15551234567',
                    phone_number_id: '123456789',
                  },
                  contacts: [
                    { profile: { name: 'Test User' }, wa_id: '1234567890' },
                  ],
                  messages: [
                    {
                      from: '1234567890',
                      id: 'wamid.test',
                      timestamp: '1700000000',
                      type: 'text',
                      text: { body: 'Hello bot!' },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      await adapter.handleWebhook(payload);

      expect(mockBridge.processMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'Hello bot!',
          channelUserId: '1234567890',
        })
      );

      expect(httpClient.sentMessages).toHaveLength(1);
      expect(httpClient.sentMessages[0].text?.body).toBe('Response from agent');
    });

    it('throws if bridge not configured', async () => {
      const adapterWithoutBridge = new WhatsAppAdapter(createConfig(), httpClient);

      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry_id',
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '15551234567',
                    phone_number_id: '123456789',
                  },
                  messages: [
                    {
                      from: '1234567890',
                      id: 'wamid.test',
                      timestamp: '1700000000',
                      type: 'text',
                      text: { body: 'Hello' },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      await expect(adapterWithoutBridge.handleWebhook(payload)).rejects.toThrow('Bridge not configured');
    });

    it('skips status updates', async () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry_id',
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '15551234567',
                    phone_number_id: '123456789',
                  },
                  statuses: [
                    {
                      id: 'wamid.test',
                      status: 'delivered',
                      timestamp: '1700000000',
                      recipient_id: '1234567890',
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      await adapter.handleWebhook(payload);

      expect(mockBridge.processMessage).not.toHaveBeenCalled();
    });
  });

  describe('sendMessage', () => {
    it('sends video message', async () => {
      await adapter.sendMessage('1234567890', {
        content: 'Watch this!',
        attachments: [{ type: 'video', url: 'https://example.com/video.mp4' }],
      });

      expect(httpClient.sentMessages[0].type).toBe('video');
      expect(httpClient.sentMessages[0].video).toEqual({
        link: 'https://example.com/video.mp4',
        caption: 'Watch this!',
      });
    });

    it('sends audio message', async () => {
      await adapter.sendMessage('1234567890', {
        content: '',
        attachments: [{ type: 'audio', url: 'https://example.com/audio.mp3' }],
      });

      expect(httpClient.sentMessages[0].type).toBe('audio');
      expect(httpClient.sentMessages[0].audio).toEqual({
        link: 'https://example.com/audio.mp3',
      });
    });
  });

  describe('start/stop', () => {
    it('start is no-op', async () => {
      await expect(adapter.start()).resolves.not.toThrow();
    });

    it('stop is no-op', async () => {
      await expect(adapter.stop()).resolves.not.toThrow();
    });
  });
});
