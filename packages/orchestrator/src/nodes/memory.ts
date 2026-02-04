/**
 * Memory Retrieval Node
 *
 * Retrieves relevant memories to provide context for the LLM.
 */

import type { AgentState } from '../graph/state.js';
import type { MemoryEntry } from '@cnidarian/core';

// ============================================================================
// Memory Provider Interface
// ============================================================================

export interface MemorySearchResult {
  id: string;
  content: string;
  similarity: number;
  metadata?: Record<string, unknown>;
}

export interface MemoryProvider {
  search(options: {
    agentId: string;
    query: string;
    limit?: number;
    threshold?: number;
  }): Promise<MemorySearchResult[]>;
}

// ============================================================================
// Memory Node
// ============================================================================

export interface MemoryNodeConfig {
  provider: MemoryProvider;
  maxMemories?: number;
  threshold?: number;
  formatContext?: (memories: MemorySearchResult[]) => string;
}

/**
 * Create memory retrieval node
 */
export function createMemoryNode(config: MemoryNodeConfig) {
  const {
    provider,
    maxMemories = 5,
    threshold = 0.7,
    formatContext = defaultContextFormatter,
  } = config;

  return async (state: AgentState): Promise<Partial<AgentState>> => {
    // Get the latest user message for context
    const latestUserMessage = [...state.messages]
      .reverse()
      .find((m) => m.role === 'user');

    if (!latestUserMessage) {
      return {
        nextNode: 'llm',
      };
    }

    try {
      // Search for relevant memories
      const results = await provider.search({
        agentId: state.agentId,
        query: latestUserMessage.content,
        limit: maxMemories,
        threshold,
      });

      // Convert to MemoryEntry format
      const memories: MemoryEntry[] = results.map((r) => ({
        id: r.id,
        agentId: state.agentId,
        content: r.content,
        tier: 'episodic',
        embedding: [],
        metadata: r.metadata,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      // Format context string for LLM
      const retrievedContext = results.length > 0 ? formatContext(results) : undefined;

      return {
        memories,
        retrievedContext,
        nextNode: 'llm',
      };
    } catch (error) {
      // Don't fail the whole request if memory retrieval fails
      console.error('Memory retrieval failed:', error);
      return {
        nextNode: 'llm',
      };
    }
  };
}

/**
 * Default context formatter
 */
function defaultContextFormatter(memories: MemorySearchResult[]): string {
  return memories
    .map((m, i) => `[${i + 1}] ${m.content}`)
    .join('\n');
}

/**
 * Route after memory retrieval
 */
export function routeFromMemory(_state: AgentState): string {
  return 'llm';
}

// ============================================================================
// Mock Memory Provider (for testing)
// ============================================================================

export class MockMemoryProvider implements MemoryProvider {
  private memories: Map<string, MemorySearchResult[]> = new Map();

  addMemories(agentId: string, memories: MemorySearchResult[]): void {
    this.memories.set(agentId, memories);
  }

  async search(options: {
    agentId: string;
    query: string;
    limit?: number;
    threshold?: number;
  }): Promise<MemorySearchResult[]> {
    const agentMemories = this.memories.get(options.agentId) ?? [];
    const limit = options.limit ?? 5;

    // Simple mock: return all memories sorted by similarity
    return agentMemories
      .filter((m) => m.similarity >= (options.threshold ?? 0))
      .slice(0, limit);
  }

  clear(): void {
    this.memories.clear();
  }
}
