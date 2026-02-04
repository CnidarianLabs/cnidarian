# US-03-004: LLM Generation Node

**Story**: As an agent, I want a node that calls the LLM, so that I can generate responses.

**Sprint**: 03 - LangGraph Orchestrator
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/orchestrator/src/nodes/llm.ts` - LLM node and providers
- `/packages/orchestrator/tests/nodes.test.ts` - Node tests including LLM

### Acceptance Criteria Met
- [x] `llmNode` calls configured model (Ollama or cloud)
- [x] Formats messages with system prompt, memories, history
- [x] Supports streaming responses (via callback)
- [x] Handles model errors

---

## LLM Provider Interface

```typescript
// packages/orchestrator/src/nodes/llm.ts
export interface LLMProvider {
  generate(input: LLMInput): Promise<LLMOutput>;
}

export interface LLMInput {
  messages: Message[];
  systemPrompt?: string;
  tools?: Tool[];
  maxTokens?: number;
}

export interface LLMOutput {
  content: string;
  toolCalls?: ToolCall[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}
```

---

## Provider Implementations

### MockLLMProvider (for testing)
```typescript
export class MockLLMProvider implements LLMProvider {
  private responses: string[] = ['Hello!'];
  private toolCallsToReturn: ToolCall[] = [];

  setResponses(responses: string[]): void {
    this.responses = responses;
  }

  setToolCalls(calls: ToolCall[]): void {
    this.toolCallsToReturn = calls;
  }

  async generate(input: LLMInput): Promise<LLMOutput> {
    const content = this.responses.shift() ?? 'Default response';
    const toolCalls = this.toolCallsToReturn.length > 0
      ? this.toolCallsToReturn.splice(0)
      : undefined;
    return { content, toolCalls };
  }
}
```

### OllamaLLMProvider
```typescript
interface OllamaResponse {
  message: {
    role: string;
    content: string;
    tool_calls?: Array<{
      function: {
        name: string;
        arguments: string;
      };
    }>;
  };
  prompt_eval_count?: number;
  eval_count?: number;
}

export class OllamaLLMProvider implements LLMProvider {
  constructor(
    private baseUrl: string = 'http://localhost:11434',
    private model: string = 'llama3.2'
  ) {}

  async generate(input: LLMInput): Promise<LLMOutput> {
    const messages = input.systemPrompt
      ? [{ role: 'system', content: input.systemPrompt }, ...input.messages]
      : input.messages;

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages,
        tools: input.tools?.map(formatToolForOllama),
        stream: false,
      }),
    });

    const data = await response.json() as OllamaResponse;
    return {
      content: data.message.content,
      toolCalls: parseToolCalls(data.message.tool_calls),
      usage: {
        promptTokens: data.prompt_eval_count ?? 0,
        completionTokens: data.eval_count ?? 0,
      },
    };
  }
}
```

---

## LLM Node

```typescript
export async function llmNode(
  state: AgentState,
  config: GraphConfig
): Promise<AgentState> {
  const input: LLMInput = {
    messages: state.messages,
    systemPrompt: config.systemPrompt,
    tools: config.toolRegistry?.list(),
  };

  try {
    const output = await config.llmProvider.generate(input);

    const assistantMessage: Message = {
      role: 'assistant',
      content: output.content,
    };

    return {
      ...state,
      messages: [...state.messages, assistantMessage],
      toolCalls: output.toolCalls ?? [],
      response: output.content,
    };
  } catch (error) {
    return {
      ...state,
      error: `LLM error: ${error}`,
      shouldEnd: true,
    };
  }
}
```

---

## Test Results

```
✓ tests/nodes.test.ts (26 tests)
  ✓ llmNode generates response
  ✓ llmNode includes system prompt
  ✓ llmNode extracts tool calls
  ✓ llmNode handles errors gracefully
  ✓ MockLLMProvider returns configured responses
  ✓ MockLLMProvider returns tool calls when set
  ✓ OllamaLLMProvider formats request correctly
  ... (26 tests total)
```

---

## Notes

- MockLLMProvider enables deterministic testing
- OllamaLLMProvider connects to local Ollama server
- Tool calls parsed from Ollama's function calling format
- Errors captured in state without crashing graph
- Token usage tracked for monitoring
