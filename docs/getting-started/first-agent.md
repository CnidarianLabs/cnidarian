# First Agent

This guide walks you through creating a fully-configured AI agent.

## Agent Configuration

An agent is defined by its configuration:

```typescript
interface AgentConfig {
  name: string;           // Display name
  persona?: string;       // Personality template
  model: string;          // LLM model ID
  systemPrompt?: string;  // Custom system prompt
  tools: string[];        // Available tools
  temperature?: number;   // Response randomness (0-1)
  maxTokens?: number;     // Max response length
}
```

## Creating via API

```bash
curl -X POST http://localhost:3001/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Research Assistant",
    "persona": "analyst",
    "model": "claude-3-opus-20240229",
    "systemPrompt": "You are a research assistant specializing in technology analysis.",
    "tools": ["web_search", "browser_navigate", "browser_screenshot"],
    "temperature": 0.3
  }'
```

## Personas

Cnidarian includes built-in personas:

| Persona | Description |
|---------|-------------|
| `helpful` | General-purpose assistant |
| `analyst` | Data analysis and research |
| `developer` | Code generation and debugging |
| `creative` | Creative writing and brainstorming |

## Available Tools

### Core Tools

| Tool | Description |
|------|-------------|
| `calculator` | Mathematical calculations |
| `web_search` | Internet search |
| `datetime` | Current date/time |

### Browser Tools

| Tool | Description |
|------|-------------|
| `browser_navigate` | Navigate to URL |
| `browser_screenshot` | Capture page screenshot |
| `browser_click` | Click element |
| `browser_type` | Type text |
| `browser_extract_dom` | Extract page content |

### IDE Tools

| Tool | Description |
|------|-------------|
| `ide_read_file` | Read file contents |
| `ide_write_file` | Create/update file |
| `ide_list_files` | List directory contents |
| `ide_run_command` | Execute terminal command |

## System Prompts

Customize agent behavior with system prompts:

```typescript
const systemPrompt = `
You are ${name}, a ${persona} agent.

## Guidelines
- Be concise and accurate
- Always cite sources
- Ask clarifying questions when needed

## Available Tools
${tools.map(t => `- ${t.name}: ${t.description}`).join('\n')}
`;
```

## Memory Configuration

Configure how the agent stores and retrieves memories:

```typescript
{
  "memory": {
    "tier": "semantic",        // short_term, episodic, semantic
    "maxResults": 10,          // Search result limit
    "minRelevance": 0.7        // Similarity threshold
  }
}
```

## Example: Code Review Agent

```bash
curl -X POST http://localhost:3001/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Code Reviewer",
    "persona": "developer",
    "model": "claude-3-opus-20240229",
    "systemPrompt": "You are an expert code reviewer. Analyze code for bugs, security issues, and best practices. Be constructive and specific.",
    "tools": [
      "ide_read_file",
      "ide_list_files",
      "web_search"
    ],
    "temperature": 0.1
  }'
```

## Testing Your Agent

Send a test message:

```bash
curl -X POST http://localhost:3001/api/agents/{agent_id}/message \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Review the file src/index.ts for potential issues",
    "userId": "user_123"
  }'
```

## Next Steps

- [Channel Adapters](../configuration/channels.md) - Connect to Telegram, Discord, etc.
- [Custom Tools](../guides/custom-tools.md) - Build your own tools
- [Memory Tiers](../configuration/memory.md) - Configure memory storage
