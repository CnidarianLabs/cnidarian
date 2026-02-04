import { describe, it, expect } from 'vitest';
import {
  type AgentConfig,
  type Message,
  type MemoryEntry,
  type ToolCall,
  type ToolResult,
  type SessionState,
  type Channel,
  AgentConfigSchema,
  MessageSchema,
  MemoryEntrySchema,
} from '../src/index.js';

describe('Core Types', () => {
  describe('AgentConfig', () => {
    it('validates a complete agent config', () => {
      const config: AgentConfig = {
        id: 'sauls_bizdev',
        name: "Saul's BizDev Agent",
        persona: 'ARCHITECT',
        model: 'ollama/qwen2.5:72b',
      };

      const result = AgentConfigSchema.safeParse(config);
      expect(result.success).toBe(true);
    });

    it('requires id and name', () => {
      const result = AgentConfigSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('Message', () => {
    it('validates user message', () => {
      const msg: Message = {
        role: 'user',
        content: 'Hello, agent!',
      };

      const result = MessageSchema.safeParse(msg);
      expect(result.success).toBe(true);
    });

    it('validates assistant message with tool calls', () => {
      const msg: Message = {
        role: 'assistant',
        content: 'Let me search for that.',
        toolCalls: [
          { id: 'call-1', name: 'web_search', args: { query: 'test' } },
        ],
      };

      const result = MessageSchema.safeParse(msg);
      expect(result.success).toBe(true);
    });

    it('rejects invalid role', () => {
      const result = MessageSchema.safeParse({
        role: 'invalid',
        content: 'test',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('MemoryEntry', () => {
    it('validates memory entry', () => {
      const entry: MemoryEntry = {
        id: 'mem-123',
        agentId: 'sauls_bizdev',
        content: 'User prefers concise responses',
        tier: 'semantic',
        createdAt: new Date(),
      };

      const result = MemoryEntrySchema.safeParse(entry);
      expect(result.success).toBe(true);
    });

    it('accepts optional embedding', () => {
      const entry: MemoryEntry = {
        id: 'mem-123',
        agentId: 'sauls_bizdev',
        content: 'Test memory',
        tier: 'short_term',
        embedding: new Array(1536).fill(0.1),
        createdAt: new Date(),
      };

      const result = MemoryEntrySchema.safeParse(entry);
      expect(result.success).toBe(true);
    });
  });

  describe('ToolCall and ToolResult', () => {
    it('types tool call correctly', () => {
      const call: ToolCall = {
        id: 'call-1',
        name: 'browser_navigate',
        args: { url: 'https://example.com' },
      };

      expect(call.name).toBe('browser_navigate');
    });

    it('types tool result correctly', () => {
      const result: ToolResult = {
        callId: 'call-1',
        success: true,
        output: { screenshot: 'base64...' },
      };

      expect(result.success).toBe(true);
    });

    it('types error result correctly', () => {
      const result: ToolResult = {
        callId: 'call-1',
        success: false,
        error: 'Network timeout',
      };

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network timeout');
    });
  });

  describe('SessionState', () => {
    it('types session state correctly', () => {
      const state: SessionState = {
        sessionId: 'sess-123',
        agentId: 'sauls_bizdev',
        channel: 'telegram',
        messages: [],
        memories: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(state.channel).toBe('telegram');
    });
  });

  describe('Channel', () => {
    it('accepts valid channels', () => {
      const channels: Channel[] = ['telegram', 'discord', 'whatsapp', 'api'];
      channels.forEach((ch) => {
        expect(['telegram', 'discord', 'whatsapp', 'api']).toContain(ch);
      });
    });
  });
});
