/**
 * Base Graph Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createBaseGraph,
  createSimpleGraph,
} from '../src/graph/base.js';
import { MockLLMProvider } from '../src/nodes/llm.js';
import { MockMemoryProvider } from '../src/nodes/memory.js';
import { ToolRegistry, calculatorTool } from '../src/tools/registry.js';

describe('createBaseGraph', () => {
  let llmProvider: MockLLMProvider;

  beforeEach(() => {
    llmProvider = new MockLLMProvider([
      { content: 'Hello!', finishReason: 'stop' },
    ]);
  });

  it('creates graph with required nodes', () => {
    const graph = createBaseGraph({
      agentId: 'test',
      llmProvider,
    });

    expect(graph.nodes).toContain('entry');
    expect(graph.nodes).toContain('llm');
    expect(graph.nodes).toContain('tools');
    expect(graph.nodes).toContain('exit');
  });

  it('includes memory node when provider given', () => {
    const memoryProvider = new MockMemoryProvider();
    const graph = createBaseGraph({
      agentId: 'test',
      llmProvider,
      memoryProvider,
    });

    expect(graph.nodes).toContain('memory');
  });

  it('has invoke method', () => {
    const graph = createBaseGraph({
      agentId: 'test',
      llmProvider,
    });

    expect(typeof graph.invoke).toBe('function');
  });

  it('has stream method', () => {
    const graph = createBaseGraph({
      agentId: 'test',
      llmProvider,
    });

    expect(typeof graph.stream).toBe('function');
  });

  describe('invoke', () => {
    it('processes simple message', async () => {
      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'Hi' }],
      });

      expect(result.response).toBe('Hello!');
      expect(result.shouldEnd).toBe(true);
    });

    it('uses system prompt', async () => {
      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
        systemPrompt: 'You are helpful',
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'Hi' }],
      });

      expect(result.systemPrompt).toBe('You are helpful');
    });

    it('overrides system prompt from input', async () => {
      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
        systemPrompt: 'Default prompt',
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'Hi' }],
        systemPrompt: 'Override prompt',
      });

      expect(result.systemPrompt).toBe('Override prompt');
    });

    it('handles tool calls', async () => {
      llmProvider.setResponses([
        {
          content: '',
          toolCalls: [
            { id: '1', name: 'calculator', arguments: { expression: '2+2' } },
          ],
          finishReason: 'tool_calls',
        },
        { content: 'The answer is 4', finishReason: 'stop' },
      ]);

      const registry = new ToolRegistry();
      registry.register(calculatorTool);

      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
        toolRegistry: registry,
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'What is 2+2?' }],
      });

      expect(result.response).toBe('The answer is 4');
      expect(result.toolResults).toHaveLength(1);
      expect(result.toolResults[0].result).toBe(4);
    });

    it('retrieves memories when provider given', async () => {
      const memoryProvider = new MockMemoryProvider();
      memoryProvider.addMemories('test', [
        { id: '1', content: 'User prefers dark mode', similarity: 0.9 },
      ]);

      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
        memoryProvider,
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'What are my preferences?' }],
      });

      expect(result.memories).toHaveLength(1);
      expect(result.retrievedContext).toContain('dark mode');
    });

    it('handles interrupt before tool execution', async () => {
      llmProvider.setResponses([
        {
          content: '',
          toolCalls: [
            { id: '1', name: 'calculator', arguments: { expression: '1+1' } },
          ],
          finishReason: 'tool_calls',
        },
      ]);

      const registry = new ToolRegistry();
      registry.register(calculatorTool);

      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
        toolRegistry: registry,
        interruptBefore: ['calculator'],
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'Calculate something' }],
      });

      expect(result.interrupted).toBe(true);
      expect(result.pendingApproval?.tool).toBe('calculator');
    });

    it('respects max turns', async () => {
      // Set up provider to always request tool calls (infinite loop prevention)
      llmProvider.setResponses([
        { content: 'Turn 1', finishReason: 'stop' },
      ]);

      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
        maxTurns: 2,
      });

      // With turnCount already at max
      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'Hi' }],
      });

      expect(result.shouldEnd).toBe(true);
    });

    it('generates unique session ID when not provided', async () => {
      const graph = createBaseGraph({
        agentId: 'test',
        llmProvider,
      });

      const result = await graph.invoke({
        messages: [{ role: 'user', content: 'Hi' }],
      });

      expect(result.sessionId).toBeDefined();
      expect(result.sessionId.startsWith('session-')).toBe(true);
    });
  });
});

describe('createSimpleGraph', () => {
  it('creates basic graph without memory', () => {
    const llmProvider = new MockLLMProvider([
      { content: 'Hello', finishReason: 'stop' },
    ]);

    const graph = createSimpleGraph({ llmProvider });

    expect(graph.nodes).not.toContain('memory');
  });

  it('accepts optional tools', async () => {
    const llmProvider = new MockLLMProvider([
      {
        content: '',
        toolCalls: [
          { id: '1', name: 'calculator', arguments: { expression: '5*5' } },
        ],
        finishReason: 'tool_calls',
      },
      { content: '25', finishReason: 'stop' },
    ]);

    const tools = new ToolRegistry();
    tools.register(calculatorTool);

    const graph = createSimpleGraph({ llmProvider, tools });

    const result = await graph.invoke({
      messages: [{ role: 'user', content: 'What is 5*5?' }],
    });

    expect(result.toolResults).toHaveLength(1);
    expect(result.toolResults[0].result).toBe(25);
  });
});
