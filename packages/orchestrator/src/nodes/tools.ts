/**
 * Tool Execution Node
 *
 * Executes tool calls from the LLM and returns results.
 */

import type { AgentState, ToolResult } from '../graph/state.js';
import type { ToolRegistry } from '../tools/registry.js';

export interface ToolNodeConfig {
  registry: ToolRegistry;
  interruptBefore?: string[];
  maxConcurrent?: number;
}

/**
 * Create tool execution node
 */
export function createToolNode(config: ToolNodeConfig) {
  const { registry, interruptBefore = [], maxConcurrent = 5 } = config;

  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const { toolCalls } = state;

    if (toolCalls.length === 0) {
      return {
        nextNode: 'llm',
      };
    }

    // Check for tools requiring approval
    for (const call of toolCalls) {
      if (interruptBefore.includes(call.name)) {
        return {
          interrupted: true,
          pendingApproval: {
            tool: call.name,
            args: call.arguments,
          },
          nextNode: 'exit',
        };
      }
    }

    // Execute tools (with concurrency limit)
    const results: ToolResult[] = [];
    const chunks = chunkArray(toolCalls, maxConcurrent);

    for (const chunk of chunks) {
      const chunkResults = await Promise.all(
        chunk.map(async (call) => {
          try {
            const result = await registry.execute(call.name, call.arguments);
            return {
              name: call.name,
              result,
            };
          } catch (error) {
            return {
              name: call.name,
              result: null,
              error: error instanceof Error ? error.message : 'Unknown error',
            };
          }
        })
      );
      results.push(...chunkResults);
    }

    // Add tool results to messages
    const toolMessages = results.map((result) => ({
      role: 'tool' as const,
      content: result.error
        ? `Error: ${result.error}`
        : JSON.stringify(result.result),
      name: result.name,
    }));

    return {
      toolResults: results,
      messages: [...state.messages, ...toolMessages],
      toolCalls: [], // Clear pending calls
      nextNode: 'llm', // Return to LLM with results
    };
  };
}

/**
 * Route after tool execution
 */
export function routeFromTools(state: AgentState): string {
  if (state.interrupted) {
    return 'exit';
  }

  // Check if all tools succeeded
  const hasErrors = state.toolResults.some((r) => r.error);
  if (hasErrors) {
    // Still go to LLM so it can handle the error
    return 'llm';
  }

  return 'llm';
}

/**
 * Helper to chunk array for concurrent execution
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}
