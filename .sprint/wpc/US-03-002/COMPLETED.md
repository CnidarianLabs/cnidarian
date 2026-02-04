# US-03-002: Tool Execution Node

**Story**: As an agent, I want a node that executes tools, so that I can take actions in the world.

**Sprint**: 03 - LangGraph Orchestrator
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/orchestrator/src/tools/registry.ts` - ToolRegistry class
- `/packages/orchestrator/src/nodes/tools.ts` - Tool execution node
- `/packages/orchestrator/tests/tools.test.ts` - Tool registry and execution tests

### Acceptance Criteria Met
- [x] `toolNode` handles tool calls from LLM
- [x] Executes registered tools with arguments
- [x] Returns tool results to state
- [x] Handles tool errors gracefully

---

## Tool Registry

```typescript
// packages/orchestrator/src/tools/registry.ts
export interface Tool {
  name: string;
  description: string;
  parameters: z.ZodType<unknown>;
  execute: (args: unknown) => Promise<unknown>;
}

export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  register(tool: Tool): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  list(): Tool[] {
    return Array.from(this.tools.values());
  }

  async execute(name: string, args: unknown): Promise<ToolResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      return { toolCallId: '', output: null, error: `Unknown tool: ${name}` };
    }

    try {
      const validArgs = tool.parameters.parse(args);
      const output = await tool.execute(validArgs);
      return { toolCallId: '', output };
    } catch (error) {
      return { toolCallId: '', output: null, error: String(error) };
    }
  }
}
```

---

## Built-in Tools

```typescript
// Calculator tool
registry.register({
  name: 'calculator',
  description: 'Evaluate mathematical expressions',
  parameters: z.object({ expression: z.string() }),
  execute: async ({ expression }) => {
    // Safe math evaluation
    return evaluate(expression);
  },
});

// Current time tool
registry.register({
  name: 'current_time',
  description: 'Get the current date and time',
  parameters: z.object({}),
  execute: async () => new Date().toISOString(),
});
```

---

## Tool Execution Node

```typescript
// packages/orchestrator/src/nodes/tools.ts
export async function toolsNode(
  state: AgentState,
  config: GraphConfig
): Promise<AgentState> {
  if (!config.toolRegistry || state.toolCalls.length === 0) {
    return state;
  }

  const results: ToolResult[] = await Promise.all(
    state.toolCalls.map(async (call) => {
      const result = await config.toolRegistry!.execute(call.name, call.args);
      return { ...result, toolCallId: call.id };
    })
  );

  // Add tool results as messages
  const toolMessages: Message[] = results.map((r) => ({
    role: 'tool' as const,
    content: r.error ?? JSON.stringify(r.output),
    toolCallId: r.toolCallId,
  }));

  return {
    ...state,
    messages: [...state.messages, ...toolMessages],
    toolCalls: [], // Clear after execution
    toolResults: [...state.toolResults, ...results],
  };
}
```

---

## Test Results

```
✓ tests/tools.test.ts (21 tests)
  ✓ registers tool
  ✓ executes calculator tool
  ✓ handles unknown tool
  ✓ validates tool arguments
  ✓ returns error on execution failure
  ✓ executes multiple tools in parallel
  ✓ lists all registered tools
  ✓ current_time returns ISO string
  ... (21 tests total)
```

---

## Notes

- Tools are validated with Zod schemas before execution
- Parallel execution for multiple tool calls
- Errors captured without crashing graph
- Tool results formatted as messages for LLM context
