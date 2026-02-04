/**
 * Base Channel Adapter
 *
 * Interface and base implementation for channel adapters.
 */

import type { Channel } from '@cnidarian/core';
import type { IncomingMessage, OutgoingResponse, ChannelProvider } from '../types.js';

// ============================================================================
// Adapter Interface
// ============================================================================

export interface ChannelAdapter {
  /** Format a response for the channel */
  formatResponse(response: OutgoingResponse): unknown;
  /** Parse incoming message into normalized format */
  parseMessage(raw: unknown): IncomingMessage;
}

// ============================================================================
// Mock Channel Provider
// ============================================================================

/**
 * Mock channel provider for testing
 */
export class MockChannelProvider implements ChannelProvider {
  channel: Channel;
  private messageHandler?: (msg: IncomingMessage) => void;
  private sentMessages: Array<{ userId: string; response: OutgoingResponse }> = [];
  private connected = false;

  constructor(channel: Channel) {
    this.channel = channel;
  }

  onMessage(handler: (msg: IncomingMessage) => void): void {
    this.messageHandler = handler;
  }

  async send(userId: string, response: OutgoingResponse): Promise<void> {
    this.sentMessages.push({ userId, response });
  }

  async connect(): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  // Test helpers
  simulateMessage(msg: Partial<IncomingMessage>): void {
    if (this.messageHandler) {
      this.messageHandler({
        id: msg.id ?? `msg-${Date.now()}`,
        channel: this.channel,
        userId: msg.userId ?? 'test-user',
        text: msg.text ?? '',
        timestamp: msg.timestamp ?? new Date(),
        ...msg,
      });
    }
  }

  getSentMessages(): Array<{ userId: string; response: OutgoingResponse }> {
    return this.sentMessages;
  }

  clearSentMessages(): void {
    this.sentMessages = [];
  }

  isConnected(): boolean {
    return this.connected;
  }
}
