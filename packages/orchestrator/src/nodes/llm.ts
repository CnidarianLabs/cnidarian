/**
 * LLM Generation Node
 *
 * Calls the LLM to generate responses or tool calls.
 */

import type { AgentState, Message, ToolCall } from '../graph/state.js';

// ============================================================================
// LLM Provider Interface
// ============================================================================

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  name?: string;
  toolCallId?: string;
}

export interface LLMToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface LLMResponse {
  content: string;
  toolCalls?: LLMToolCall[];
  finishReason: 'stop' | 'tool_calls' | 'length' | 'error';
}

export interface LLMProvider {
  generate(
    messages: LLMMessage[],
    options?: {
      tools?: Array<{
        name: string;
        description: string;
        parameters: Record<string, unknown>;
      }>;
      maxTokens?: number;
      temperature?: number;
    }
  ): Promise<LLMResponse>;
}

// ============================================================================
// LLM Node
// ============================================================================

export interface LLMNodeConfig {
  provider: LLMProvider;
  tools?: Array<{
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }>;
  maxTokens?: number;
  temperature?: number;
  maxTurns?: number;
}

/**
 * Create LLM generation node
 */
export function createLLMNode(config: LLMNodeConfig) {
  const {
    provider,
    tools,
    maxTokens = 4096,
    temperature = 0.7,
    maxTurns = 10,
  } = config;

  return async (state: AgentState): Promise<Partial<AgentState>> => {
    // Check turn limit
    if (state.turnCount >= maxTurns) {
      return {
        response: 'Maximum conversation turns reached.',
        shouldEnd: true,
        nextNode: 'exit',
      };
    }

    // Build messages array
    const llmMessages: LLMMessage[] = [];

    // Add system prompt
    if (state.systemPrompt) {
      llmMessages.push({
        role: 'system',
        content: state.systemPrompt,
      });
    }

    // Add retrieved context from memories
    if (state.retrievedContext) {
      llmMessages.push({
        role: 'system',
        content: `Relevant context from memory:\n${state.retrievedContext}`,
      });
    }

    // Add conversation messages
    for (const msg of state.messages) {
      llmMessages.push({
        role: msg.role,
        content: msg.content,
        name: msg.name,
        toolCallId: msg.toolCallId,
      });
    }

    // Call LLM
    try {
      const response = await provider.generate(llmMessages, {
        tools,
        maxTokens,
        temperature,
      });

      // Handle tool calls
      if (response.toolCalls && response.toolCalls.length > 0) {
        const newToolCalls: ToolCall[] = response.toolCalls.map((tc) => ({
          id: tc.id,
          name: tc.name,
          arguments: tc.arguments,
        }));

        // Add assistant message with tool calls indicator
        const assistantMessage: Message = {
          role: 'assistant',
          content: response.content || `Calling tools: ${newToolCalls.map((t) => t.name).join(', ')}`,
        };

        return {
          messages: [...state.messages, assistantMessage],
          toolCalls: newToolCalls,
          nextNode: 'tools',
        };
      }

      // Regular response
      const assistantMessage: Message = {
        role: 'assistant',
        content: response.content,
      };

      return {
        messages: [...state.messages, assistantMessage],
        response: response.content,
        shouldEnd: true,
        nextNode: 'exit',
      };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'LLM generation failed',
        shouldEnd: true,
        nextNode: 'exit',
      };
    }
  };
}

/**
 * Route after LLM generation
 */
export function routeFromLLM(state: AgentState): string {
  if (state.toolCalls.length > 0) {
    return 'tools';
  }

  return 'exit';
}

// ============================================================================
// Mock LLM Provider (for testing)
// ============================================================================

export class MockLLMProvider implements LLMProvider {
  private responses: LLMResponse[] = [];
  private callIndex = 0;

  constructor(responses?: LLMResponse[]) {
    this.responses = responses ?? [];
  }

  setResponses(responses: LLMResponse[]): void {
    this.responses = responses;
    this.callIndex = 0;
  }

  addResponse(response: LLMResponse): void {
    this.responses.push(response);
  }

  async generate(): Promise<LLMResponse> {
    if (this.callIndex >= this.responses.length) {
      return {
        content: 'Mock response',
        finishReason: 'stop',
      };
    }

    return this.responses[this.callIndex++];
  }

  getCallCount(): number {
    return this.callIndex;
  }

  reset(): void {
    this.callIndex = 0;
  }
}

// ============================================================================
// Ollama LLM Provider
// ============================================================================

export interface OllamaConfig {
  host?: string;
  model?: string;
}

export class OllamaLLMProvider implements LLMProvider {
  private host: string;
  private model: string;

  constructor(config: OllamaConfig = {}) {
    this.host = config.host ?? 'http://localhost:11434';
    this.model = config.model ?? 'llama3.2';
  }

  async generate(
    messages: LLMMessage[],
    options?: {
      tools?: Array<{
        name: string;
        description: string;
        parameters: Record<string, unknown>;
      }>;
      maxTokens?: number;
      temperature?: number;
    }
  ): Promise<LLMResponse> {
    const response = await fetch(`${this.host}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        stream: false,
        options: {
          num_predict: options?.maxTokens ?? 4096,
          temperature: options?.temperature ?? 0.7,
        },
        // Ollama tool format
        tools: options?.tools?.map((t) => ({
          type: 'function',
          function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          },
        })),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Ollama API error: ${error}`);
    }

    interface OllamaResponse {
      message?: {
        content?: string;
        tool_calls?: Array<{
          function: {
            name: string;
            arguments: Record<string, unknown>;
          };
        }>;
      };
    }

    const data = (await response.json()) as OllamaResponse;

    // Parse tool calls from Ollama response
    const toolCalls: LLMToolCall[] = [];
    if (data.message?.tool_calls) {
      for (const tc of data.message.tool_calls) {
        toolCalls.push({
          id: `tool-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name: tc.function.name,
          arguments: tc.function.arguments,
        });
      }
    }

    return {
      content: data.message?.content ?? '',
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      finishReason: toolCalls.length > 0 ? 'tool_calls' : 'stop',
    };
  }
}
