/**
 * Base Agent Graph
 *
 * The foundation graph for all Cnidarian agents.
 * Uses LangGraph's StateGraph for typed state management.
 */

import { END } from '@langchain/langgraph';
import type { AgentState } from './state.js';
import { createInitialState } from './state.js';
import { createEntryNode, routeFromEntry } from '../nodes/entry.js';
import { createToolNode, routeFromTools } from '../nodes/tools.js';
import { createLLMNode, routeFromLLM, type LLMProvider } from '../nodes/llm.js';
import { createMemoryNode, routeFromMemory, type MemoryProvider } from '../nodes/memory.js';
import { createExitNode } from '../nodes/exit.js';
import { ToolRegistry } from '../tools/registry.js';

// ============================================================================
// Graph Configuration
// ============================================================================

export interface BaseGraphConfig {
  agentId: string;

  // Providers
  llmProvider: LLMProvider;
  memoryProvider?: MemoryProvider;
  toolRegistry?: ToolRegistry;

  // System prompt
  systemPrompt?: string;

  // Options
  retrieveMemories?: boolean;
  maxMemories?: number;
  memoryThreshold?: number;
  interruptBefore?: string[];
  maxTurns?: number;
  maxTokens?: number;
  temperature?: number;
}

// ============================================================================
// Compiled Graph Type
// ============================================================================

export interface CompiledGraph {
  invoke(input: Partial<AgentState>): Promise<AgentState>;
  stream(input: Partial<AgentState>): AsyncGenerator<Partial<AgentState>>;
  nodes: string[];
  edges: Array<{ from: string; to: string }>;
}

// ============================================================================
// Graph Builder
// ============================================================================

/**
 * Create the base agent graph
 */
export function createBaseGraph(config: BaseGraphConfig): CompiledGraph {
  const {
    agentId,
    llmProvider,
    memoryProvider,
    toolRegistry = new ToolRegistry(),
    systemPrompt,
    retrieveMemories = !!memoryProvider,
    maxMemories = 5,
    memoryThreshold = 0.7,
    interruptBefore = [],
    maxTurns = 10,
    maxTokens = 4096,
    temperature = 0.7,
  } = config;

  // Create nodes
  const entryNode = createEntryNode({ retrieveMemories });

  const memoryNode = memoryProvider
    ? createMemoryNode({
        provider: memoryProvider,
        maxMemories,
        threshold: memoryThreshold,
      })
    : null;

  const toolNode = createToolNode({
    registry: toolRegistry,
    interruptBefore,
  });

  const llmNode = createLLMNode({
    provider: llmProvider,
    tools: toolRegistry.getSchemas(),
    maxTokens,
    temperature,
    maxTurns,
  });

  const exitNode = createExitNode({});

  // Build the graph
  // Note: This is a simplified implementation that mimics LangGraph behavior
  // In production, use the actual @langchain/langgraph package

  const nodes = ['entry', 'llm', 'tools', 'exit'];
  if (memoryNode) {
    nodes.splice(1, 0, 'memory');
  }

  const edges: Array<{ from: string; to: string }> = [
    { from: 'entry', to: memoryNode ? 'memory' : 'llm' },
    { from: 'llm', to: 'tools' },
    { from: 'llm', to: 'exit' },
    { from: 'tools', to: 'llm' },
    { from: 'tools', to: 'exit' },
  ];

  if (memoryNode) {
    edges.push({ from: 'memory', to: 'llm' });
  }

  // Compile the graph
  const invoke = async (input: Partial<AgentState>): Promise<AgentState> => {
    // Initialize state
    let state: AgentState = {
      ...createInitialState(agentId, input.sessionId ?? `session-${Date.now()}`),
      ...input,
      systemPrompt: input.systemPrompt ?? systemPrompt,
    };

    // Execute graph
    let currentNode = 'entry';
    const maxIterations = 20; // Safety limit
    let iterations = 0;

    while (currentNode !== END && iterations < maxIterations) {
      iterations++;

      let updates: Partial<AgentState> = {};

      switch (currentNode) {
        case 'entry':
          updates = await entryNode(state);
          currentNode = routeFromEntry({ ...state, ...updates });
          break;

        case 'memory':
          if (memoryNode) {
            updates = await memoryNode(state);
            currentNode = routeFromMemory({ ...state, ...updates });
          } else {
            currentNode = 'llm';
          }
          break;

        case 'llm':
          updates = await llmNode(state);
          currentNode = routeFromLLM({ ...state, ...updates });
          break;

        case 'tools':
          updates = await toolNode(state);
          currentNode = routeFromTools({ ...state, ...updates });
          break;

        case 'exit':
          updates = await exitNode(state);
          currentNode = END;
          break;

        default:
          currentNode = END;
      }

      // Apply updates
      state = { ...state, ...updates };
    }

    return state;
  };

  // Stream implementation (simplified)
  async function* stream(
    input: Partial<AgentState>
  ): AsyncGenerator<Partial<AgentState>> {
    // For now, just yield the final result
    // In production, this would yield intermediate states
    const result = await invoke(input);
    yield result;
  }

  return {
    invoke,
    stream,
    nodes,
    edges,
  };
}

// ============================================================================
// Quick Graph Factory
// ============================================================================

/**
 * Create a simple graph with just LLM and tools
 */
export function createSimpleGraph(config: {
  llmProvider: LLMProvider;
  systemPrompt?: string;
  tools?: ToolRegistry;
}): CompiledGraph {
  return createBaseGraph({
    agentId: 'default',
    llmProvider: config.llmProvider,
    toolRegistry: config.tools,
    systemPrompt: config.systemPrompt,
    retrieveMemories: false,
  });
}
