# @cnidarian/orchestrator

LangGraph orchestration for Cnidarian AI agents.

## Installation

```bash
npm install @cnidarian/orchestrator
# or
pnpm add @cnidarian/orchestrator
```

## Usage

```typescript
import {
  createBaseGraph,
  createSimpleGraph,
  ToolRegistry,
  OllamaLLMProvider
} from '@cnidarian/orchestrator';

// Create LLM provider
const llm = new OllamaLLMProvider({
  host: 'http://localhost:11434',
  model: 'qwen2.5:72b'
});

// Create tool registry
const tools = new ToolRegistry();
tools.register({
  name: 'calculator',
  description: 'Perform calculations',
  parameters: { expression: { type: 'string' } },
  execute: async ({ expression }) => eval(expression)
});

// Create agent graph
const graph = createSimpleGraph({
  llmProvider: llm,
  systemPrompt: 'You are a helpful assistant.',
  tools
});

// Run the agent
const result = await graph.invoke({
  messages: [{ role: 'user', content: 'What is 2 + 2?' }]
});

console.log(result.response);
```

## Features

- **LangGraph Integration**: State machine-based agent orchestration
- **Tool System**: Extensible tool registry with MCP support
- **Multiple LLM Providers**: Ollama, OpenAI, Anthropic
- **Checkpointing**: State persistence for long-running conversations
- **Memory Integration**: Automatic context retrieval

## Built-in Tools

- `calculator` - Mathematical expressions
- `currentTime` - Current date/time

## Nodes

- `entry` - Initialize state
- `llm` - LLM generation
- `tools` - Tool execution
- `memory` - Memory operations
- `exit` - Finalize response

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
