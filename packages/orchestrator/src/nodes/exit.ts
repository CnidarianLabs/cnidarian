/**
 * Exit Node
 *
 * Formats the final response and handles cleanup.
 */

import type { AgentState } from '../graph/state.js';

export interface ExitNodeConfig {
  formatResponse?: (state: AgentState) => string;
}

/**
 * Create exit node
 */
export function createExitNode(config: ExitNodeConfig = {}) {
  const { formatResponse } = config;

  return async (state: AgentState): Promise<Partial<AgentState>> => {
    // Handle error state
    if (state.error) {
      return {
        response: `Error: ${state.error}`,
        shouldEnd: true,
      };
    }

    // Handle interruption
    if (state.interrupted && state.pendingApproval) {
      return {
        response: `Action requires approval: ${state.pendingApproval.tool}`,
        shouldEnd: false, // Not really ended, waiting for approval
      };
    }

    // Format response if custom formatter provided
    if (formatResponse && !state.response) {
      return {
        response: formatResponse(state),
        shouldEnd: true,
      };
    }

    // Default: use existing response
    return {
      shouldEnd: true,
    };
  };
}

/**
 * Default response formatter
 */
export function defaultResponseFormatter(state: AgentState): string {
  // Get the last assistant message
  const lastAssistant = [...state.messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  return lastAssistant?.content ?? 'No response generated.';
}
