import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp, startServer } from '../src/server.js';
import { createInMemoryAgentStore } from '../src/stores/memory.js';
import { WebSocket } from 'ws';
import type { Server } from 'http';
import type { AgentStore } from '../src/types.js';

// Wrapper class that buffers messages
class TestWebSocket {
  ws: WebSocket;
  messages: any[] = [];
  private resolve?: (msg: any) => void;

  constructor(url: string) {
    this.ws = new WebSocket(url);

    this.ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        this.messages.push(msg);

        // If someone is waiting, resolve immediately
        if (this.resolve) {
          const r = this.resolve;
          this.resolve = undefined;
          r(msg);
        }
      } catch {
        // ignore parse errors
      }
    });
  }

  async waitForOpen(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }
      this.ws.on('open', () => resolve());
      this.ws.on('error', reject);
      setTimeout(() => reject(new Error('Connection timeout')), 5000);
    });
  }

  // Wait for a message of specific type, checking buffer first
  async waitFor(type: string, timeoutMs = 5000): Promise<any> {
    // Check existing buffer
    const existing = this.messages.find((m) => m.type === type);
    if (existing) {
      return existing;
    }

    // Wait for new message
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.resolve = undefined;
        reject(new Error(`Timeout waiting for ${type}`));
      }, timeoutMs);

      // Check again in case race condition
      const found = this.messages.find((m) => m.type === type);
      if (found) {
        clearTimeout(timeout);
        resolve(found);
        return;
      }

      // Setup listener for future messages
      const check = (msg: any) => {
        if (msg.type === type) {
          clearTimeout(timeout);
          this.resolve = undefined;
          resolve(msg);
        }
      };

      this.resolve = check;
    });
  }

  // Collect messages until a specific type
  async collectUntil(endType: string, timeoutMs = 10000): Promise<any[]> {
    const result: any[] = [];

    // Check if we already have the end message
    const endIndex = this.messages.findIndex((m) => m.type === endType || m.type === 'error');
    if (endIndex >= 0) {
      return this.messages.slice(0, endIndex + 1);
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Timeout collecting until ${endType}`));
      }, timeoutMs);

      const handler = (data: Buffer) => {
        try {
          const msg = JSON.parse(data.toString());
          result.push(msg);
          if (msg.type === endType || msg.type === 'error') {
            clearTimeout(timeout);
            this.ws.off('message', handler);
            resolve(result);
          }
        } catch {
          // ignore
        }
      };

      // Copy already buffered messages
      for (const msg of this.messages) {
        result.push(msg);
        if (msg.type === endType || msg.type === 'error') {
          clearTimeout(timeout);
          resolve(result);
          return;
        }
      }

      this.ws.on('message', handler);
    });
  }

  send(data: object) {
    this.ws.send(JSON.stringify(data));
  }

  async close(): Promise<void> {
    return new Promise((resolve) => {
      if (this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        resolve();
        return;
      }
      this.ws.on('close', () => resolve());
      this.ws.close();
      setTimeout(() => resolve(), 1000);
    });
  }
}

describe('WebSocket Streaming', () => {
  let server: Server;
  let closeServer: (() => Promise<void>) | undefined;
  let agentStore: AgentStore;
  let testAgentId: string;
  let port: number;

  beforeAll(async () => {
    port = 3100 + Math.floor(Math.random() * 900);
    agentStore = createInMemoryAgentStore();
    const config = { agentStore };
    const app = createApp(config);
    const result = await startServer(app, port, config);
    server = result.server;
    closeServer = result.close;

    const agent = await agentStore.create({ name: 'Test Agent', model: 'test-model' });
    testAgentId = agent.id;
  }, 15000);

  afterAll(async () => {
    if (closeServer) {
      await closeServer();
    }
  }, 10000);

  describe('Connection', () => {
    it('upgrades HTTP to WebSocket for valid agent', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        expect(tws.ws.readyState).toBe(WebSocket.OPEN);
      } finally {
        await tws.close();
      }
    });

    it('rejects connection for non-existent agent', async () => {
      let errorOccurred = false;
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/invalid-agent-id`);
      try {
        await tws.waitForOpen();
      } catch {
        errorOccurred = true;
      }
      expect(errorOccurred).toBe(true);
      await tws.close();
    });

    it('sends welcome message on connect', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        const msg = await tws.waitFor('connected');
        expect(msg.type).toBe('connected');
        expect(msg.agentId).toBe(testAgentId);
        expect(msg.sessionId).toBeDefined();
      } finally {
        await tws.close();
      }
    });
  });

  describe('Messaging', () => {
    it('streams tokens for message', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.send({ type: 'message', content: 'Hello, how are you?' });

        const messages = await tws.collectUntil('done');
        const tokenMessages = messages.filter((m) => m.type === 'token');
        const doneMessage = messages.find((m) => m.type === 'done');

        expect(tokenMessages.length).toBeGreaterThan(0);
        expect(doneMessage).toBeDefined();
      } finally {
        await tws.close();
      }
    }, 15000);

    it('sends done event when response complete', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.send({ type: 'message', content: 'Test message' });

        const messages = await tws.collectUntil('done');
        const doneMessage = messages.find((m) => m.type === 'done');

        expect(doneMessage).toBeDefined();
        expect(doneMessage.fullResponse).toBeDefined();
      } finally {
        await tws.close();
      }
    }, 15000);

    it('includes session ID in response', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.send({ type: 'message', content: 'Hello', sessionId: 'custom-session-123' });

        const messages = await tws.collectUntil('done');
        const doneMsg = messages.find((m) => m.type === 'done');

        expect(doneMsg).toBeDefined();
        expect(doneMsg.sessionId).toBe('custom-session-123');
      } finally {
        await tws.close();
      }
    }, 15000);

    it('handles malformed message gracefully', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.ws.send('not valid json');

        const msg = await tws.waitFor('error');
        expect(msg.type).toBe('error');
        expect(msg.error).toContain('Invalid message format');
      } finally {
        await tws.close();
      }
    });

    it('handles missing content gracefully', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.send({ type: 'message' });

        const msg = await tws.waitFor('error');
        expect(msg.type).toBe('error');
        expect(msg.error).toContain('Message content required');
      } finally {
        await tws.close();
      }
    });
  });

  describe('Heartbeat', () => {
    it('responds to ping with pong', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.send({ type: 'ping' });

        const msg = await tws.waitFor('pong');
        expect(msg.type).toBe('pong');
        expect(msg.timestamp).toBeDefined();
      } finally {
        await tws.close();
      }
    });

    it('responds to typing event with acknowledgment', async () => {
      const tws = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      try {
        await tws.waitForOpen();
        await tws.waitFor('connected');

        tws.send({ type: 'typing' });

        const msg = await tws.waitFor('typing_ack');
        expect(msg.type).toBe('typing_ack');
      } finally {
        await tws.close();
      }
    });
  });

  describe('Multiple Connections', () => {
    it('handles multiple simultaneous connections', async () => {
      const tws1 = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);
      const tws2 = new TestWebSocket(`ws://localhost:${port}/ws/agents/${testAgentId}`);

      try {
        await Promise.all([tws1.waitForOpen(), tws2.waitForOpen()]);

        const [msg1, msg2] = await Promise.all([
          tws1.waitFor('connected'),
          tws2.waitFor('connected'),
        ]);

        expect(msg1.type).toBe('connected');
        expect(msg2.type).toBe('connected');
        expect(msg1.sessionId).not.toBe(msg2.sessionId);
      } finally {
        await Promise.all([tws1.close(), tws2.close()]);
      }
    });
  });
});
