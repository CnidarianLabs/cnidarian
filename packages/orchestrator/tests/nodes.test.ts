/**
 * Node Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createInitialState, type AgentState } from '../src/graph/state.js';
import { createEntryNode, routeFromEntry } from '../src/nodes/entry.js';
import { createToolNode, routeFromTools } from '../src/nodes/tools.js';
import {
  createLLMNode,
  routeFromLLM,
  MockLLMProvider,
} from '../src/nodes/llm.js';
import { createMemoryNode, MockMemoryProvider } from '../src/nodes/memory.js';
import { createExitNode, defaultResponseFormatter } from '../src/nodes/exit.js';
import { ToolRegistry, calculatorTool } from '../src/tools/registry.js';

describe('Entry Node', () => {
  it('increments turn count', async () => {
    const node = createEntryNode();
    const state = createInitialState('agent-1', 'session-1');

    const result = await node(state);

    expect(result.turnCount).toBe(1);
  });

  it('routes to memory when memories needed', async () => {
    const node = createEntryNode({ retrieveMemories: true });
    const state = createInitialState('agent-1', 'session-1');

    const result = await node(state);

    expect(result.nextNode).toBe('memory');
  });

  it('routes to llm when memories disabled', async () => {
    const node = createEntryNode({ retrieveMemories: false });
    const state = createInitialState('agent-1', 'session-1');

    const result = await node(state);

    expect(result.nextNode).toBe('llm');
  });

  it('routes to tools when tool calls pending', async () => {
    const node = createEntryNode({ retrieveMemories: false });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      toolCalls: [{ id: '1', name: 'calc', arguments: {} }],
    };

    const result = await node(state);

    expect(result.nextNode).toBe('tools');
  });
});

describe('routeFromEntry', () => {
  it('routes to exit on error', () => {
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      error: 'Something went wrong',
    };

    expect(routeFromEntry(state)).toBe('exit');
  });

  it('follows explicit nextNode', () => {
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      nextNode: 'memory',
    };

    expect(routeFromEntry(state)).toBe('memory');
  });

  it('defaults to llm', () => {
    const state = createInitialState('agent-1', 'session-1');

    expect(routeFromEntry(state)).toBe('llm');
  });
});

describe('Tool Node', () => {
  let registry: ToolRegistry;

  beforeEach(() => {
    registry = new ToolRegistry();
    registry.register(calculatorTool);
  });

  it('returns to llm when no tool calls', async () => {
    const node = createToolNode({ registry });
    const state = createInitialState('agent-1', 'session-1');

    const result = await node(state);

    expect(result.nextNode).toBe('llm');
  });

  it('executes tool calls', async () => {
    const node = createToolNode({ registry });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      toolCalls: [
        { id: '1', name: 'calculator', arguments: { expression: '2 + 2' } },
      ],
    };

    const result = await node(state);

    expect(result.toolResults).toHaveLength(1);
    expect(result.toolResults![0].result).toBe(4);
    expect(result.toolCalls).toEqual([]);
    expect(result.nextNode).toBe('llm');
  });

  it('handles tool errors gracefully', async () => {
    const node = createToolNode({ registry });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      toolCalls: [
        { id: '1', name: 'nonexistent', arguments: {} },
      ],
    };

    const result = await node(state);

    expect(result.toolResults).toHaveLength(1);
    expect(result.toolResults![0].error).toBeDefined();
  });

  it('interrupts for tools requiring approval', async () => {
    const node = createToolNode({
      registry,
      interruptBefore: ['calculator'],
    });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      toolCalls: [
        { id: '1', name: 'calculator', arguments: { expression: '1 + 1' } },
      ],
    };

    const result = await node(state);

    expect(result.interrupted).toBe(true);
    expect(result.pendingApproval?.tool).toBe('calculator');
    expect(result.nextNode).toBe('exit');
  });
});

describe('LLM Node', () => {
  it('generates response', async () => {
    const provider = new MockLLMProvider([
      { content: 'Hello!', finishReason: 'stop' },
    ]);
    const node = createLLMNode({ provider });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [{ role: 'user', content: 'Hi' }],
    };

    const result = await node(state);

    expect(result.response).toBe('Hello!');
    expect(result.shouldEnd).toBe(true);
    expect(result.nextNode).toBe('exit');
  });

  it('handles tool calls', async () => {
    const provider = new MockLLMProvider([
      {
        content: '',
        toolCalls: [
          { id: '1', name: 'calculator', arguments: { expression: '1+1' } },
        ],
        finishReason: 'tool_calls',
      },
    ]);
    const node = createLLMNode({ provider });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [{ role: 'user', content: 'What is 1+1?' }],
    };

    const result = await node(state);

    expect(result.toolCalls).toHaveLength(1);
    expect(result.nextNode).toBe('tools');
  });

  it('includes system prompt', async () => {
    const provider = new MockLLMProvider([
      { content: 'Response', finishReason: 'stop' },
    ]);
    const node = createLLMNode({ provider });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      systemPrompt: 'You are helpful',
      messages: [{ role: 'user', content: 'Hi' }],
    };

    await node(state);

    expect(provider.getCallCount()).toBe(1);
  });

  it('respects max turns', async () => {
    const provider = new MockLLMProvider();
    const node = createLLMNode({ provider, maxTurns: 5 });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      turnCount: 5,
      messages: [{ role: 'user', content: 'Hi' }],
    };

    const result = await node(state);

    expect(result.response).toContain('Maximum conversation turns');
    expect(result.shouldEnd).toBe(true);
  });

  it('handles LLM errors', async () => {
    const provider = {
      generate: vi.fn().mockRejectedValue(new Error('LLM unavailable')),
    };
    const node = createLLMNode({ provider });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [{ role: 'user', content: 'Hi' }],
    };

    const result = await node(state);

    expect(result.error).toBe('LLM unavailable');
    expect(result.shouldEnd).toBe(true);
  });
});

describe('routeFromLLM', () => {
  it('routes to tools when tool calls present', () => {
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      toolCalls: [{ id: '1', name: 'calc', arguments: {} }],
    };

    expect(routeFromLLM(state)).toBe('tools');
  });

  it('routes to exit when no tool calls', () => {
    const state = createInitialState('agent-1', 'session-1');

    expect(routeFromLLM(state)).toBe('exit');
  });
});

describe('Memory Node', () => {
  it('retrieves memories based on user message', async () => {
    const provider = new MockMemoryProvider();
    provider.addMemories('agent-1', [
      { id: '1', content: 'User likes pizza', similarity: 0.9 },
    ]);

    const node = createMemoryNode({ provider });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [{ role: 'user', content: 'What food do I like?' }],
    };

    const result = await node(state);

    expect(result.memories).toHaveLength(1);
    expect(result.retrievedContext).toContain('pizza');
    expect(result.nextNode).toBe('llm');
  });

  it('continues without memories when no user message', async () => {
    const provider = new MockMemoryProvider();
    const node = createMemoryNode({ provider });
    const state = createInitialState('agent-1', 'session-1');

    const result = await node(state);

    expect(result.nextNode).toBe('llm');
  });

  it('handles provider errors gracefully', async () => {
    const provider = {
      search: vi.fn().mockRejectedValue(new Error('DB error')),
    };
    const node = createMemoryNode({ provider });
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const result = await node(state);

    // Should not throw, just continue without memories
    expect(result.nextNode).toBe('llm');
  });
});

describe('Exit Node', () => {
  it('handles error state', async () => {
    const node = createExitNode();
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      error: 'Something broke',
    };

    const result = await node(state);

    expect(result.response).toContain('Error: Something broke');
    expect(result.shouldEnd).toBe(true);
  });

  it('handles interruption', async () => {
    const node = createExitNode();
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      interrupted: true,
      pendingApproval: { tool: 'delete_file', args: { path: '/test' } },
    };

    const result = await node(state);

    expect(result.response).toContain('requires approval');
    expect(result.shouldEnd).toBe(false);
  });

  it('uses custom formatter', async () => {
    const node = createExitNode({
      formatResponse: (state) => `Custom: ${state.agentId}`,
    });
    const state = createInitialState('agent-1', 'session-1');

    const result = await node(state);

    expect(result.response).toBe('Custom: agent-1');
  });
});

describe('defaultResponseFormatter', () => {
  it('returns last assistant message', () => {
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello!' },
        { role: 'user', content: 'Bye' },
        { role: 'assistant', content: 'Goodbye!' },
      ],
    };

    expect(defaultResponseFormatter(state)).toBe('Goodbye!');
  });

  it('returns fallback when no assistant message', () => {
    const state: AgentState = {
      ...createInitialState('agent-1', 'session-1'),
      messages: [{ role: 'user', content: 'Hi' }],
    };

    expect(defaultResponseFormatter(state)).toBe('No response generated.');
  });
});
