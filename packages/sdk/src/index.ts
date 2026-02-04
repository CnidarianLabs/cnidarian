/**
 * @cnidarian/sdk
 *
 * Unified SDK for Cnidarian AI agents.
 * Re-exports all packages for convenient single-import access.
 *
 * @example
 * ```typescript
 * import {
 *   // Core types
 *   AgentConfig, Message, Memory,
 *   // Memory
 *   MemoryClient,
 *   // Orchestrator
 *   createSimpleGraph, ToolRegistry, OllamaLLMProvider,
 *   // Gateway
 *   GatewayBridge,
 *   // Browser
 *   BrowserSessionManager,
 *   // IDE
 *   WorkspaceManager,
 *   // API
 *   createApp, startServer,
 *   // Auth
 *   useAgentRegistry
 * } from '@cnidarian/sdk';
 * ```
 */

// ============================================================================
// Core - Types and Utilities
// ============================================================================
export * from '@cnidarian/core';

// ============================================================================
// Memory - PostgreSQL + pgvector
// ============================================================================
export {
  MemoryClient,
  createDatabaseClient,
  type MemorySearchResult,
  type MemoryStoreOptions,
} from '@cnidarian/memory';

// ============================================================================
// Orchestrator - LangGraph
// ============================================================================
export {
  createBaseGraph,
  createSimpleGraph,
  ToolRegistry,
  OllamaLLMProvider,
  calculatorTool,
  currentTimeTool,
  type AgentState,
  type LLMProvider,
  type Tool,
  type ToolResult,
} from '@cnidarian/orchestrator';

// ============================================================================
// Gateway - Message Channels
// ============================================================================
export {
  GatewayBridge,
  SessionManager,
  type ChannelAdapter,
  type GatewayConfig,
} from '@cnidarian/gateway';

// ============================================================================
// Browser - Playwright Automation
// ============================================================================
export {
  BrowserSessionManager,
  type BrowserSession,
  type NavigationOptions,
  type ScreenshotOptions,
  type DOMExtractionOptions,
} from '@cnidarian/browser';

// ============================================================================
// IDE - Sandboxed Workspaces
// ============================================================================
export {
  WorkspaceManager,
  FileOperations,
  Terminal,
  type Workspace,
  type WorkspaceConfig,
  type TerminalResult,
} from '@cnidarian/ide';

// ============================================================================
// API - REST Server
// ============================================================================
export {
  createApp,
  startServer,
  createAuthMiddleware,
  validateSecrets,
  validateSecretsOrExit,
  type AppConfig,
  type AuthProvider,
} from '@cnidarian/api';

// ============================================================================
// Convenience Function
// ============================================================================

import type { AgentConfig } from '@cnidarian/core';

export interface CnidarianConfig {
  /** Agent configuration */
  agent: AgentConfig;
  /** LLM provider settings */
  llm: {
    provider: 'ollama' | 'openai' | 'anthropic';
    host?: string;
    model: string;
    apiKey?: string;
  };
  /** Database connection (optional, falls back to SQLite) */
  database?: {
    url?: string;
    ssl?: 'disable' | 'require' | 'verify-full';
  };
  /** Enable browser automation */
  browser?: boolean;
  /** Enable IDE workspaces */
  ide?: boolean;
}

/**
 * Create a fully configured Cnidarian agent with all services.
 *
 * @example
 * ```typescript
 * const cnidarian = await createCnidarian({
 *   agent: { name: 'my-agent', model: 'gpt-4' },
 *   llm: { provider: 'ollama', model: 'qwen2.5:72b' }
 * });
 *
 * const response = await cnidarian.chat('Hello!');
 * ```
 */
export async function createCnidarian(config: CnidarianConfig) {
  const { OllamaLLMProvider, createSimpleGraph, ToolRegistry } = await import(
    '@cnidarian/orchestrator'
  );
  const { loadTemplate } = await import('@cnidarian/core');

  // Load system prompts
  let systemPrompt = '';
  try {
    const [soul, agents, ethics] = await Promise.all([
      loadTemplate('SOUL.md'),
      loadTemplate('AGENTS.md'),
      loadTemplate('ETHICS.md'),
    ]);
    systemPrompt = `${soul}\n\n${agents}\n\n${ethics}`;
  } catch {
    systemPrompt = `You are ${config.agent.name}, a helpful AI assistant.`;
  }

  // Create LLM provider
  let llmProvider: InstanceType<typeof OllamaLLMProvider>;
  if (config.llm.provider === 'ollama') {
    llmProvider = new OllamaLLMProvider({
      host: config.llm.host ?? 'http://localhost:11434',
      model: config.llm.model,
    });
  } else {
    throw new Error(`LLM provider '${config.llm.provider}' not yet supported in SDK convenience function. Use individual packages for OpenAI/Anthropic.`);
  }

  // Create tool registry
  const { calculatorTool, currentTimeTool } = await import(
    '@cnidarian/orchestrator'
  );
  const toolRegistry = new ToolRegistry();
  toolRegistry.register(calculatorTool);
  toolRegistry.register(currentTimeTool);

  // Create graph
  const graph = createSimpleGraph({
    llmProvider,
    systemPrompt,
    tools: toolRegistry,
  });

  // Conversation state
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  return {
    /**
     * Send a message and get a response
     */
    async chat(message: string): Promise<string> {
      messages.push({ role: 'user', content: message });

      const result = await graph.invoke({
        messages,
        systemPrompt,
      });

      const response = result.response ?? result.error ?? 'No response';
      messages.push({ role: 'assistant', content: response });

      return response;
    },

    /**
     * Get conversation history
     */
    getHistory() {
      return [...messages];
    },

    /**
     * Clear conversation history
     */
    clearHistory() {
      messages.length = 0;
    },

    /**
     * Access the underlying graph
     */
    graph,

    /**
     * Access the tool registry
     */
    tools: toolRegistry,
  };
}
