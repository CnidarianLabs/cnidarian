/**
 * Gateway Bridge Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GatewayBridge, createBridge } from '../src/bridge.js';
import { MockChannelProvider } from '../src/adapters/base.js';
import type { OrchestratorClient, IncomingMessage } from '../src/types.js';

describe('GatewayBridge', () => {
  let bridge: GatewayBridge;
  let mockOrchestrator: OrchestratorClient;
  let telegramProvider: MockChannelProvider;

  beforeEach(() => {
    mockOrchestrator = {
      invoke: vi.fn().mockResolvedValue({
        response: 'Hello!',
        shouldEnd: false,
      }),
    };

    bridge = createBridge({
      agentId: 'test-agent',
      orchestrator: mockOrchestrator,
      systemPrompt: 'You are a helpful assistant',
      maxRetries: 0, // Disable retries for faster tests
    });

    telegramProvider = new MockChannelProvider('telegram');
    bridge.registerProvider(telegramProvider);
  });

  afterEach(async () => {
    await bridge.stop();
  });

  describe('createBridge', () => {
    it('creates a bridge instance', () => {
      expect(bridge).toBeInstanceOf(GatewayBridge);
    });
  });

  describe('registerProvider', () => {
    it('registers channel provider', () => {
      const discordProvider = new MockChannelProvider('discord');
      bridge.registerProvider(discordProvider);

      // Should not throw
      expect(true).toBe(true);
    });
  });

  describe('start / stop', () => {
    it('connects providers on start', async () => {
      await bridge.start();

      expect(telegramProvider.isConnected()).toBe(true);
    });

    it('disconnects providers on stop', async () => {
      await bridge.start();
      await bridge.stop();

      expect(telegramProvider.isConnected()).toBe(false);
    });
  });

  describe('handleMessage', () => {
    it('invokes orchestrator with user message', async () => {
      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      const response = await bridge.handleMessage(msg);

      expect(mockOrchestrator.invoke).toHaveBeenCalled();
      const callArgs = (mockOrchestrator.invoke as any).mock.calls[0][0];
      expect(callArgs.agentId).toBe('test-agent');
      expect(callArgs.sessionId).toBeDefined();
      expect(callArgs.systemPrompt).toBe('You are a helpful assistant');
      // First call should have the user message
      expect(callArgs.messages.some((m: any) => m.role === 'user' && m.content === 'Hello')).toBe(true);
      expect(response.text).toBe('Hello!');
    });

    it('accumulates messages across calls', async () => {
      const msg1: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      const msg2: IncomingMessage = {
        id: 'msg-2',
        channel: 'telegram',
        userId: 'user-1',
        text: 'How are you?',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg1);
      await bridge.handleMessage(msg2);

      const lastCallArgs = (mockOrchestrator.invoke as any).mock.calls[1][0];
      // Should have user, assistant, user messages
      expect(lastCallArgs.messages.length).toBeGreaterThanOrEqual(3);
      expect(lastCallArgs.messages.some((m: any) => m.content === 'Hello')).toBe(true);
      expect(lastCallArgs.messages.some((m: any) => m.content === 'How are you?')).toBe(true);
    });

    it('sends response to channel', async () => {
      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      const sent = telegramProvider.getSentMessages();
      expect(sent).toHaveLength(1);
      expect(sent[0].userId).toBe('user-1');
      expect(sent[0].response.text).toBe('Hello!');
    });

    it('handles orchestrator error', async () => {
      (mockOrchestrator.invoke as any).mockRejectedValue(
        new Error('Orchestrator failed')
      );

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      const response = await bridge.handleMessage(msg);

      expect(response.isError).toBe(true);
      expect(response.text).toContain('trouble processing');
    });

    it('retries on transient error', async () => {
      let callCount = 0;
      (mockOrchestrator.invoke as any).mockImplementation(async () => {
        callCount++;
        if (callCount < 2) {
          throw new Error('Transient error');
        }
        return { response: 'Success after retry', shouldEnd: false };
      });

      const bridgeWithRetry = createBridge({
        agentId: 'test-agent',
        orchestrator: mockOrchestrator,
        maxRetries: 3,
      });
      const provider = new MockChannelProvider('telegram');
      bridgeWithRetry.registerProvider(provider);

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      const response = await bridgeWithRetry.handleMessage(msg);

      expect(callCount).toBe(2);
      expect(response.text).toBe('Success after retry');

      await bridgeWithRetry.stop();
    }, 10000); // Increase timeout for retry test

    it('emits message event', async () => {
      const messageHandler = vi.fn();
      bridge.on('message', messageHandler);

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      expect(messageHandler).toHaveBeenCalledWith(msg);
    });

    it('emits response event', async () => {
      const responseHandler = vi.fn();
      bridge.on('response', responseHandler);

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      expect(responseHandler).toHaveBeenCalledWith(
        expect.objectContaining({ text: 'Hello!' }),
        msg
      );
    });

    it('emits session:start on new session', async () => {
      const sessionHandler = vi.fn();
      bridge.on('session:start', sessionHandler);

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      expect(sessionHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          channel: 'telegram',
          userId: 'user-1',
        })
      );
    });

    it('emits error event on failure', async () => {
      (mockOrchestrator.invoke as any).mockRejectedValue(
        new Error('Test error')
      );

      const errorHandler = vi.fn();
      bridge.on('error', errorHandler);

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      expect(errorHandler).toHaveBeenCalledWith(expect.any(Error), msg);
    });
  });

  describe('message flow via provider', () => {
    it('handles message from provider', async () => {
      await bridge.start();

      // Simulate message from telegram
      telegramProvider.simulateMessage({
        userId: 'user-1',
        text: 'Hello from provider',
      });

      // Give async handler time to run
      await new Promise((r) => setTimeout(r, 50));

      const sent = telegramProvider.getSentMessages();
      expect(sent).toHaveLength(1);
      expect(sent[0].response.text).toBe('Hello!');
    });
  });

  describe('getActiveSessions', () => {
    it('returns active sessions', async () => {
      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Hello',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      const sessions = bridge.getActiveSessions();

      expect(sessions).toHaveLength(1);
      expect(sessions[0].userId).toBe('user-1');
    });
  });

  describe('shouldEnd handling', () => {
    it('ends session when orchestrator returns shouldEnd', async () => {
      (mockOrchestrator.invoke as any).mockResolvedValue({
        response: 'Goodbye!',
        shouldEnd: true,
      });

      const sessionEndHandler = vi.fn();
      bridge.on('session:end', sessionEndHandler);

      const msg: IncomingMessage = {
        id: 'msg-1',
        channel: 'telegram',
        userId: 'user-1',
        text: 'Bye',
        timestamp: new Date(),
      };

      await bridge.handleMessage(msg);

      expect(sessionEndHandler).toHaveBeenCalled();
    });
  });
});

describe('multiple channels', () => {
  it('routes messages to correct channel', async () => {
    const mockOrchestrator: OrchestratorClient = {
      invoke: vi.fn().mockResolvedValue({
        response: 'Response',
        shouldEnd: false,
      }),
    };

    const bridge = createBridge({
      agentId: 'test-agent',
      orchestrator: mockOrchestrator,
      maxRetries: 0,
    });

    const telegramProvider = new MockChannelProvider('telegram');
    const discordProvider = new MockChannelProvider('discord');

    bridge.registerProvider(telegramProvider);
    bridge.registerProvider(discordProvider);

    await bridge.start();

    // Message to telegram
    const telegramMsg: IncomingMessage = {
      id: 'tg-1',
      channel: 'telegram',
      userId: 'tg-user',
      text: 'Hello telegram',
      timestamp: new Date(),
    };

    await bridge.handleMessage(telegramMsg);

    expect(telegramProvider.getSentMessages()).toHaveLength(1);
    expect(discordProvider.getSentMessages()).toHaveLength(0);

    await bridge.stop();
  });
});
