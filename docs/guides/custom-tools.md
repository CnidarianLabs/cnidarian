# Building Custom Tools

Tools extend agent capabilities. This guide shows how to create custom tools.

## Tool Structure

```typescript
import { z } from 'zod';
import type { ToolDefinition } from '@cnidarian/orchestrator';

const myTool: ToolDefinition = {
  name: 'my_tool',
  description: 'Does something useful',
  schema: z.object({
    input: z.string().describe('The input to process'),
    options: z.object({
      format: z.enum(['json', 'text']).default('json'),
    }).optional(),
  }),
  execute: async (args, context) => {
    // Tool implementation
    return {
      result: args.input.toUpperCase(),
      format: args.options?.format ?? 'json',
    };
  },
};
```

## Registering Tools

```typescript
import { ToolRegistry } from '@cnidarian/orchestrator';

const registry = new ToolRegistry();
registry.register(myTool.name, myTool);
```

## Context

Tools receive context with:
- `agentId` - Current agent
- `sessionId` - Current session
- `memory` - Memory client
- `browser` - Browser session (if available)
- `workspace` - IDE workspace (if available)

## Best Practices

1. **Validate inputs** - Use Zod schemas
2. **Handle errors gracefully** - Return error objects, don't throw
3. **Log important actions** - For debugging
4. **Keep tools focused** - One tool, one purpose
