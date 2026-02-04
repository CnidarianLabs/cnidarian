/**
 * Entry Node
 *
 * Routes incoming messages to the appropriate handler.
 */

import type { AgentState } from '../graph/state.js';

export interface EntryNodeConfig {
  retrieveMemories?: boolean;
  maxMemories?: number;
}

/**
 * Entry node - processes incoming user message and routes to next node
 */
export function createEntryNode(config: EntryNodeConfig = {}) {
  const { retrieveMemories = true } = config;

  return async (state: AgentState): Promise<Partial<AgentState>> => {
    // Increment turn count
    const turnCount = state.turnCount + 1;

    // Determine next node based on state
    let nextNode: string;

    if (retrieveMemories && state.memories.length === 0) {
      // First, retrieve relevant memories
      nextNode = 'memory';
    } else if (state.toolCalls.length > 0) {
      // Handle pending tool calls
      nextNode = 'tools';
    } else {
      // Default: go to LLM
      nextNode = 'llm';
    }

    return {
      turnCount,
      nextNode,
    };
  };
}

/**
 * Determine next node based on current state
 */
export function routeFromEntry(state: AgentState): string {
  // If there's an error, go to exit
  if (state.error) {
    return 'exit';
  }

  // Follow explicit routing
  if (state.nextNode) {
    return state.nextNode;
  }

  // Default to LLM
  return 'llm';
}
