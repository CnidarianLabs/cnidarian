# MCP Integration

Model Context Protocol (MCP) enables agents to use external tools and resources.

## Connecting to MCP Servers

```typescript
import { MCPClient } from '@cnidarian/orchestrator';

const client = new MCPClient({
  name: 'memory-bank',
  command: 'npx',
  args: ['-y', '@anthropic/mcp-memory-bank'],
});

await client.connect();
```

## Using MCP Tools

Once connected, MCP tools are available:

```typescript
const tools = await client.listTools();
// [{ name: 'store_memory', description: '...' }, ...]

const result = await client.callTool('store_memory', {
  content: 'Important fact',
  tags: ['knowledge'],
});
```

## Built-in MCP Servers

| Server | Description |
|--------|-------------|
| memory-bank | Persistent memory storage |
| filesystem | File system access |
| github | GitHub operations |

## Configuration UI

Use Settings > MCP Servers to manage connections via the dashboard.
