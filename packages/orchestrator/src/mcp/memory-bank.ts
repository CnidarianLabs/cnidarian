/**
 * Memory Bank MCP integration for project-level memory persistence
 *
 * Uses the memory-bank-mcp server to provide:
 * - Project-level memory storage
 * - Cross-session context retention
 * - Semantic search over memories
 */
import { MCPClient } from './client.js';
import type { MCPServerConfig, MCPToolResult } from './types.js';
import path from 'path';

/**
 * Default configuration for memory-bank-mcp server
 */
export const MEMORY_BANK_CONFIG: MCPServerConfig = {
  name: 'memory-bank',
  command: 'npx',
  args: ['-y', '@anthropic/memory-bank-mcp'],
  env: {
    MEMORY_BANK_PATH: './.memory-bank',
  },
  autoConnect: true,
};

/**
 * Memory bank entry
 */
export interface MemoryBankEntry {
  key: string;
  value: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Memory bank search result
 */
export interface MemoryBankSearchResult {
  key: string;
  value: string;
  score: number;
  metadata?: Record<string, unknown>;
}

/**
 * Options for setting up memory bank
 */
export interface MemoryBankOptions {
  /** Path to store memories (defaults to .memory-bank in project root) */
  storagePath?: string;
  /** Custom MCP client (defaults to creating new one) */
  mcpClient?: MCPClient;
  /** Additional environment variables */
  env?: Record<string, string>;
}

/**
 * Memory bank wrapper for high-level memory operations
 */
export class MemoryBank {
  private mcpClient: MCPClient;
  private serverName: string = 'memory-bank';
  private isConnected: boolean = false;

  constructor(mcpClient?: MCPClient) {
    this.mcpClient = mcpClient || new MCPClient();
  }

  /**
   * Connect to the memory bank server
   */
  async connect(options: MemoryBankOptions = {}): Promise<void> {
    if (this.isConnected) {
      return;
    }

    const storagePath = options.storagePath || './.memory-bank';

    const config: MCPServerConfig = {
      ...MEMORY_BANK_CONFIG,
      env: {
        ...MEMORY_BANK_CONFIG.env,
        MEMORY_BANK_PATH: storagePath,
        ...options.env,
      },
    };

    await this.mcpClient.connect(config);
    this.isConnected = true;
  }

  /**
   * Disconnect from the memory bank server
   */
  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    await this.mcpClient.disconnect(this.serverName);
    this.isConnected = false;
  }

  /**
   * Write a memory to the bank
   */
  async write(key: string, value: string, metadata?: Record<string, unknown>): Promise<void> {
    this.ensureConnected();

    await this.mcpClient.callTool(`${this.serverName}/write_memory`, {
      key,
      value,
      metadata: metadata || {},
    });
  }

  /**
   * Read a memory from the bank
   */
  async read(key: string): Promise<MemoryBankEntry | null> {
    this.ensureConnected();

    try {
      const result = await this.mcpClient.callTool(`${this.serverName}/read_memory`, {
        key,
      });

      if (result.isError || !result.content.length) {
        return null;
      }

      const text = result.content[0].text;
      if (!text) {
        return null;
      }

      // Parse the response
      try {
        const parsed = JSON.parse(text);
        return {
          key,
          value: parsed.value || text,
          metadata: parsed.metadata,
          createdAt: parsed.createdAt,
          updatedAt: parsed.updatedAt,
        };
      } catch {
        // If not JSON, return raw text
        return {
          key,
          value: text,
        };
      }
    } catch (error) {
      // Key not found
      return null;
    }
  }

  /**
   * Search memories by query
   */
  async search(query: string, limit: number = 10): Promise<MemoryBankSearchResult[]> {
    this.ensureConnected();

    const result = await this.mcpClient.callTool(`${this.serverName}/search_memory`, {
      query,
      limit,
    });

    if (result.isError || !result.content.length) {
      return [];
    }

    const text = result.content[0].text;
    if (!text) {
      return [];
    }

    try {
      const parsed = JSON.parse(text);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /**
   * List all memories
   */
  async list(): Promise<string[]> {
    this.ensureConnected();

    const result = await this.mcpClient.callTool(`${this.serverName}/list_memories`, {});

    if (result.isError || !result.content.length) {
      return [];
    }

    const text = result.content[0].text;
    if (!text) {
      return [];
    }

    try {
      const parsed = JSON.parse(text);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /**
   * Delete a memory from the bank
   */
  async delete(key: string): Promise<boolean> {
    this.ensureConnected();

    try {
      await this.mcpClient.callTool(`${this.serverName}/delete_memory`, {
        key,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if memory bank is connected
   */
  isReady(): boolean {
    return this.isConnected;
  }

  /**
   * Get the underlying MCP client
   */
  getMCPClient(): MCPClient {
    return this.mcpClient;
  }

  private ensureConnected(): void {
    if (!this.isConnected) {
      throw new Error('Memory bank is not connected. Call connect() first.');
    }
  }
}

/**
 * Create a memory bank with project-specific configuration
 */
export function createMemoryBank(projectPath: string): MemoryBank {
  const memoryBank = new MemoryBank();
  return memoryBank;
}

/**
 * Setup memory bank for a project
 */
export async function setupMemoryBank(
  projectPath: string,
  options: Omit<MemoryBankOptions, 'storagePath'> = {}
): Promise<MemoryBank> {
  const storagePath = path.join(projectPath, '.memory-bank');
  const memoryBank = new MemoryBank(options.mcpClient);
  await memoryBank.connect({ ...options, storagePath });
  return memoryBank;
}

/**
 * Bridge to sync existing memory package to memory bank
 *
 * This allows the existing @cnidarian/memory package to be
 * synchronized with the MCP memory bank for cross-tool access.
 */
export interface MemoryClient {
  search(options: { agentId?: string; limit?: number; tier?: string }): Promise<
    Array<{
      id: string;
      content: string;
      metadata?: Record<string, unknown>;
    }>
  >;
}

/**
 * Sync memories from the database to memory bank
 */
export async function syncMemoryToBank(
  memoryClient: MemoryClient,
  memoryBank: MemoryBank,
  agentId: string
): Promise<number> {
  // Get recent memories from database
  const memories = await memoryClient.search({
    agentId,
    limit: 100,
    tier: 'semantic',
  });

  // Write to memory bank
  let synced = 0;
  for (const memory of memories) {
    try {
      await memoryBank.write(`memory:${memory.id}`, memory.content, {
        ...memory.metadata,
        agentId,
        syncedAt: new Date().toISOString(),
      });
      synced++;
    } catch {
      // Continue on individual failures
    }
  }

  return synced;
}
