/**
 * Agent State Tests
 */

import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  validateState,
  messagesReducer,
  toolCallsReducer,
  toolResultsReducer,
  AgentStateSchema,
} from '../src/graph/state.js';

describe('AgentState', () => {
  describe('createInitialState', () => {
    it('creates state with required fields', () => {
      const state = createInitialState('agent-1', 'session-1');

      expect(state.agentId).toBe('agent-1');
      expect(state.sessionId).toBe('session-1');
      expect(state.messages).toEqual([]);
      expect(state.memories).toEqual([]);
      expect(state.toolCalls).toEqual([]);
      expect(state.toolResults).toEqual([]);
      expect(state.shouldEnd).toBe(false);
      expect(state.turnCount).toBe(0);
      expect(state.startedAt).toBeInstanceOf(Date);
    });

    it('accepts optional system prompt', () => {
      const state = createInitialState('agent-1', 'session-1', 'You are helpful');

      expect(state.systemPrompt).toBe('You are helpful');
    });
  });

  describe('validateState', () => {
    it('validates valid state', () => {
      const state = createInitialState('agent-1', 'session-1');
      const validated = validateState(state);

      expect(validated.agentId).toBe('agent-1');
    });

    it('throws on invalid state', () => {
      expect(() => validateState({})).toThrow();
      expect(() => validateState({ agentId: 123 })).toThrow();
    });
  });

  describe('messagesReducer', () => {
    it('appends single message', () => {
      const existing = [{ role: 'user' as const, content: 'Hello' }];
      const incoming = { role: 'assistant' as const, content: 'Hi!' };

      const result = messagesReducer(existing, incoming);

      expect(result).toHaveLength(2);
      expect(result[1].content).toBe('Hi!');
    });

    it('appends multiple messages', () => {
      const existing = [{ role: 'user' as const, content: 'Hello' }];
      const incoming = [
        { role: 'assistant' as const, content: 'Hi!' },
        { role: 'user' as const, content: 'How are you?' },
      ];

      const result = messagesReducer(existing, incoming);

      expect(result).toHaveLength(3);
    });
  });

  describe('toolCallsReducer', () => {
    it('replaces existing calls', () => {
      const existing = [{ id: '1', name: 'old', arguments: {} }];
      const incoming = [{ id: '2', name: 'new', arguments: {} }];

      const result = toolCallsReducer(existing, incoming);

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('new');
    });
  });

  describe('toolResultsReducer', () => {
    it('appends single result', () => {
      const existing = [{ name: 'calc', result: 4 }];
      const incoming = { name: 'time', result: '12:00' };

      const result = toolResultsReducer(existing, incoming);

      expect(result).toHaveLength(2);
    });

    it('appends multiple results', () => {
      const existing: any[] = [];
      const incoming = [
        { name: 'calc', result: 4 },
        { name: 'time', result: '12:00' },
      ];

      const result = toolResultsReducer(existing, incoming);

      expect(result).toHaveLength(2);
    });
  });
});
