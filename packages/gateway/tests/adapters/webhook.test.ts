import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import * as crypto from 'crypto';
import {
  WebhookAdapter,
  createWebhookAdapter,
  createWebhookAdapterFromEnv,
  type WebhookConfig,
  type WebhookPayload,
} from '../../src/adapters/webhook.js';
import type { GatewayBridge } from '../../src/types.js';

// Mock bridge
function createMockBridge(): GatewayBridge & {
  processMessage: ReturnType<typeof vi.fn>;
} {
  return {
    processMessage: vi.fn().mockResolvedValue({
      text: 'Response from agent',
      metadata: {},
    }),
    start: vi.fn(),
    stop: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  };
}

describe('WebhookAdapter', () => {
  let adapter: WebhookAdapter;
  let bridge: ReturnType<typeof createMockBridge>;
  let config: WebhookConfig;

  beforeEach(() => {
    vi.clearAllMocks();
    bridge = createMockBridge();
    config = {};
  });

  afterEach(async () => {
    if (adapter) {
      await adapter.stop();
    }
  });

  describe('createWebhookAdapter', () => {
    it('creates adapter with default config', () => {
      adapter = createWebhookAdapter({}, bridge);
      expect(adapter).toBeDefined();
      expect(adapter.name).toBe('webhook');
    });

    it('creates adapter with custom config', () => {
      adapter = createWebhookAdapter(
        {
          secret: 'my-secret',
          signatureHeader: 'x-custom-sig',
          hashAlgorithm: 'sha512',
        },
        bridge
      );
      expect(adapter).toBeDefined();
      expect(adapter.name).toBe('webhook');
    });
  });

  describe('Signature Verification', () => {
    it('skips verification when no secret configured', () => {
      adapter = createWebhookAdapter({}, bridge);
      const result = adapter.verifySignature('payload', undefined);
      expect(result.valid).toBe(true);
    });

    it('fails when secret configured but signature missing', () => {
      adapter = createWebhookAdapter({ secret: 'my-secret' }, bridge);
      const result = adapter.verifySignature('payload', undefined);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Missing signature');
    });

    it('verifies valid SHA256 signature', () => {
      const secret = 'my-secret';
      const payload = '{"text":"hello"}';
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(payload);
      const signature = hmac.digest('hex');

      adapter = createWebhookAdapter({ secret }, bridge);
      const result = adapter.verifySignature(payload, signature);
      expect(result.valid).toBe(true);
    });

    it('verifies signature with sha256= prefix', () => {
      const secret = 'my-secret';
      const payload = '{"text":"hello"}';
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(payload);
      const signature = `sha256=${hmac.digest('hex')}`;

      adapter = createWebhookAdapter({ secret }, bridge);
      const result = adapter.verifySignature(payload, signature);
      expect(result.valid).toBe(true);
    });

    it('fails for invalid signature', () => {
      adapter = createWebhookAdapter({ secret: 'my-secret' }, bridge);
      const result = adapter.verifySignature('payload', 'invalid');
      expect(result.valid).toBe(false);
    });

    it('fails for wrong signature', () => {
      const secret = 'my-secret';
      const payload = '{"text":"hello"}';
      // Create signature with wrong secret
      const hmac = crypto.createHmac('sha256', 'wrong-secret');
      hmac.update(payload);
      const signature = hmac.digest('hex');

      adapter = createWebhookAdapter({ secret }, bridge);
      const result = adapter.verifySignature(payload, signature);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid signature');
    });

    it('supports custom hash algorithm', () => {
      const secret = 'my-secret';
      const payload = '{"text":"hello"}';
      const hmac = crypto.createHmac('sha512', secret);
      hmac.update(payload);
      const signature = hmac.digest('hex');

      adapter = createWebhookAdapter({ secret, hashAlgorithm: 'sha512' }, bridge);
      const result = adapter.verifySignature(payload, signature);
      expect(result.valid).toBe(true);
    });
  });

  describe('Message Parsing', () => {
    it('parses basic payload', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        chatId: 'chat-456',
        text: 'Hello webhook!',
      };

      const parsed = adapter.parseMessage(payload);

      expect(parsed.channel).toBe('webhook');
      expect(parsed.channelUserId).toBe('user-123');
      expect(parsed.channelChatId).toBe('chat-456');
      expect(parsed.content).toBe('Hello webhook!');
      expect(parsed.text).toBe('Hello webhook!');
    });

    it('uses content as alias for text', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        content: 'Message via content field',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.content).toBe('Message via content field');
      expect(parsed.text).toBe('Message via content field');
    });

    it('generates message ID if not provided', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.id).toMatch(/^wh-\d+-[a-z0-9]+$/);
    });

    it('uses provided message ID', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        id: 'custom-id-123',
        userId: 'user-123',
        text: 'Hello',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.id).toBe('custom-id-123');
    });

    it('defaults to anonymous userId', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        text: 'Hello',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.channelUserId).toBe('anonymous');
    });

    it('defaults chatId to userId', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.channelChatId).toBe('user-123');
    });

    it('extracts userId from headers', () => {
      adapter = createWebhookAdapter({ userIdHeader: 'x-user-id' }, bridge);

      const payload: WebhookPayload = {
        text: 'Hello',
      };

      const headers = { 'x-user-id': 'header-user' };
      const parsed = adapter.parseMessage(payload, headers);
      expect(parsed.channelUserId).toBe('header-user');
    });

    it('extracts chatId from headers', () => {
      adapter = createWebhookAdapter({ chatIdHeader: 'x-chat-id' }, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
      };

      const headers = { 'x-chat-id': 'header-chat' };
      const parsed = adapter.parseMessage(payload, headers);
      expect(parsed.channelChatId).toBe('header-chat');
    });

    it('payload values take precedence over headers', () => {
      adapter = createWebhookAdapter(
        { userIdHeader: 'x-user-id', chatIdHeader: 'x-chat-id' },
        bridge
      );

      const payload: WebhookPayload = {
        userId: 'payload-user',
        chatId: 'payload-chat',
        text: 'Hello',
      };

      const headers = { 'x-user-id': 'header-user', 'x-chat-id': 'header-chat' };
      const parsed = adapter.parseMessage(payload, headers);
      expect(parsed.channelUserId).toBe('payload-user');
      expect(parsed.channelChatId).toBe('payload-chat');
    });

    it('parses string timestamp', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
        timestamp: '2026-02-03T12:00:00Z',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.timestamp).toBeInstanceOf(Date);
      expect(parsed.timestamp.toISOString()).toBe('2026-02-03T12:00:00.000Z');
    });

    it('parses numeric timestamp', () => {
      adapter = createWebhookAdapter({}, bridge);
      const timestamp = Date.now();

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
        timestamp,
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.timestamp.getTime()).toBe(timestamp);
    });

    it('includes metadata', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
        metadata: { source: 'external', priority: 'high' },
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.metadata).toEqual({ source: 'external', priority: 'high' });
    });

    it('includes username', () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        username: 'TestUser',
        text: 'Hello',
      };

      const parsed = adapter.parseMessage(payload);
      expect(parsed.username).toBe('TestUser');
    });
  });

  describe('handleWebhook', () => {
    it('processes webhook and returns response', async () => {
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = {
        userId: 'user-123',
        text: 'Hello',
      };

      const result = await adapter.handleWebhook(payload);

      expect(result.success).toBe(true);
      expect(result.response?.text).toBe('Response from agent');
      expect(bridge.processMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          channel: 'webhook',
          channelUserId: 'user-123',
          text: 'Hello',
        })
      );
    });

    it('verifies signature when configured', async () => {
      const secret = 'my-secret';
      const payload: WebhookPayload = { userId: 'user-123', text: 'Hello' };
      const rawBody = JSON.stringify(payload);
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(rawBody);
      const signature = hmac.digest('hex');

      adapter = createWebhookAdapter({ secret }, bridge);

      const result = await adapter.handleWebhook(
        payload,
        { 'x-signature-256': signature },
        rawBody
      );

      expect(result.success).toBe(true);
    });

    it('fails with invalid signature', async () => {
      adapter = createWebhookAdapter({ secret: 'my-secret' }, bridge);

      const payload: WebhookPayload = { userId: 'user-123', text: 'Hello' };
      const rawBody = JSON.stringify(payload);

      const result = await adapter.handleWebhook(
        payload,
        { 'x-signature-256': 'invalid-signature' },
        rawBody
      );

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(bridge.processMessage).not.toHaveBeenCalled();
    });

    it('handles bridge processing errors', async () => {
      bridge.processMessage.mockRejectedValueOnce(new Error('Processing failed'));
      adapter = createWebhookAdapter({}, bridge);

      const payload: WebhookPayload = { userId: 'user-123', text: 'Hello' };
      const result = await adapter.handleWebhook(payload);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Processing failed');
    });

    it('passes headers to message parser', async () => {
      adapter = createWebhookAdapter(
        { userIdHeader: 'x-user-id' },
        bridge
      );

      const payload: WebhookPayload = { text: 'Hello' };
      await adapter.handleWebhook(payload, { 'x-user-id': 'header-user' });

      expect(bridge.processMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          channelUserId: 'header-user',
        })
      );
    });
  });

  describe('Lifecycle', () => {
    it('starts and stops cleanly', async () => {
      adapter = createWebhookAdapter({}, bridge);

      await adapter.start();
      expect(adapter.isRunning).toBe(true);

      await adapter.stop();
      expect(adapter.isRunning).toBe(false);
    });

    it('handles multiple start calls gracefully', async () => {
      adapter = createWebhookAdapter({}, bridge);

      await adapter.start();
      await adapter.start(); // Should not throw

      expect(adapter.isRunning).toBe(true);
    });

    it('handles stop when not started', async () => {
      adapter = createWebhookAdapter({}, bridge);

      await adapter.stop(); // Should not throw
      expect(adapter.isRunning).toBe(false);
    });
  });

  describe('sendMessage', () => {
    it('logs warning for outbound messages', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      adapter = createWebhookAdapter({}, bridge);

      await adapter.sendMessage({
        channelChatId: 'chat-123',
        content: 'Hello',
      });

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('does not support outbound')
      );
      warnSpy.mockRestore();
    });
  });

  describe('createWebhookAdapterFromEnv', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('creates adapter with default values', () => {
      adapter = createWebhookAdapterFromEnv(bridge);
      expect(adapter).toBeDefined();
      expect(adapter.name).toBe('webhook');
    });

    it('uses environment variables when set', () => {
      process.env.WEBHOOK_SECRET = 'env-secret';
      process.env.WEBHOOK_SIGNATURE_HEADER = 'x-custom-sig';
      process.env.WEBHOOK_HASH_ALGORITHM = 'sha512';
      process.env.WEBHOOK_USER_ID_HEADER = 'x-uid';
      process.env.WEBHOOK_CHAT_ID_HEADER = 'x-cid';

      adapter = createWebhookAdapterFromEnv(bridge);

      // Verify secret is used in signature verification
      const payload = 'test';
      const result = adapter.verifySignature(payload, undefined);
      // Should fail because secret is configured but no signature provided
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Missing signature');
    });
  });
});
