import { randomUUID } from 'crypto';
import type { Agent, SendMessageRequest, SendMessageResponse } from '../types.js';

/**
 * Orchestrator provider interface for message handling
 */
export interface OrchestratorProvider {
  sendMessage(
    agent: Agent,
    request: SendMessageRequest
  ): Promise<SendMessageResponse>;
}

/**
 * Create a mock orchestrator provider for testing
 */
export function createMockOrchestratorProvider(): OrchestratorProvider {
  return {
    async sendMessage(
      agent: Agent,
      request: SendMessageRequest
    ): Promise<SendMessageResponse> {
      // Simulate processing
      const sessionId = request.sessionId || randomUUID();
      const toolsUsed: string[] = [];

      // Simple mock responses
      let response = `Hello! I'm ${agent.name}. I received your message: "${request.text}"`;

      // Simulate tool usage for certain queries
      if (request.text.toLowerCase().includes('calculate') || request.text.includes('+')) {
        toolsUsed.push('calculator');
        response = `The result is 4. (I used the calculator tool)`;
      }

      if (request.text.toLowerCase().includes('time')) {
        toolsUsed.push('current_time');
        response = `The current time is ${new Date().toISOString()}`;
      }

      return {
        response,
        sessionId,
        toolsUsed,
        tokensUsed: {
          input: request.text.length,
          output: response.length,
        },
      };
    },
  };
}

/**
 * Create a real orchestrator provider using @cnidarian/orchestrator
 */
export async function createOrchestratorProvider(config: {
  llmProvider?: 'ollama' | 'mock';
  llmModel?: string;
  llmBaseUrl?: string;
}): Promise<OrchestratorProvider> {
  // Dynamic import to avoid requiring orchestrator in tests
  const {
    createSimpleGraph,
    MockLLMProvider,
    OllamaLLMProvider,
    defaultToolRegistry,
  } = await import('@cnidarian/orchestrator');

  const llmProvider =
    config.llmProvider === 'ollama'
      ? new OllamaLLMProvider({
          model: config.llmModel || 'qwen2.5:72b',
          baseUrl: config.llmBaseUrl || 'http://localhost:11434',
        })
      : new MockLLMProvider();

  return {
    async sendMessage(
      agent: Agent,
      request: SendMessageRequest
    ): Promise<SendMessageResponse> {
      const graph = createSimpleGraph({
        llmProvider,
        systemPrompt: agent.systemPrompt || undefined,
        tools: defaultToolRegistry,
      });

      const sessionId = request.sessionId || randomUUID();

      const result = await graph.invoke({
        sessionId,
        messages: [
          {
            role: 'user',
            content: request.text,
          },
        ],
        metadata: request.metadata,
      });

      // Extract response from final state
      const lastMessage = result.messages[result.messages.length - 1];
      const response =
        lastMessage?.role === 'assistant'
          ? (lastMessage.content as string)
          : 'No response generated';

      // Extract tools used
      const toolsUsed = result.toolResults?.map((r) => r.toolName) || [];

      return {
        response,
        sessionId: result.sessionId,
        toolsUsed,
      };
    },
  };
}
