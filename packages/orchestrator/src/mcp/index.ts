/**
 * MCP (Model Context Protocol) integration for Cnidarian orchestrator
 *
 * @example
 * ```typescript
 * import { MCPClient, MemoryBank } from '@cnidarian/orchestrator';
 *
 * const client = new MCPClient();
 * await client.connect({
 *   name: 'memory-bank',
 *   command: 'npx',
 *   args: ['-y', '@anthropic/memory-bank-mcp'],
 * });
 *
 * const tools = client.getTools();
 *
 * // Or use MemoryBank directly
 * const memoryBank = new MemoryBank();
 * await memoryBank.connect();
 * await memoryBank.write('key', 'value');
 * ```
 */

export { MCPClient } from './client.js';
export type {
  MCPServerConfig,
  MCPServerStatus,
  MCPServerInfo,
  MCPCapabilities,
  MCPToolDefinition,
  MCPResourceDefinition,
  MCPPromptDefinition,
  MCPPromptArgument,
  MCPToolResult,
  MCPContent,
  MCPClientEvents,
} from './types.js';
export { MCPServerConfigSchema } from './types.js';

// Memory Bank
export {
  MemoryBank,
  MEMORY_BANK_CONFIG,
  createMemoryBank,
  setupMemoryBank,
  syncMemoryToBank,
} from './memory-bank.js';
export type {
  MemoryBankEntry,
  MemoryBankSearchResult,
  MemoryBankOptions,
  MemoryClient,
} from './memory-bank.js';
