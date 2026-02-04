# Agent Configuration

## Configuration Options

```typescript
interface AgentConfig {
  name: string;
  persona?: string;
  model: string;
  systemPrompt?: string;
  tools: string[];
  temperature?: number;
  maxTokens?: number;
}
```

## Personas

| Persona | Description |
|---------|-------------|
| `helpful` | General-purpose assistant |
| `analyst` | Research and analysis |
| `developer` | Code generation |
| `creative` | Creative writing |

## Example

```json
{
  "name": "Research Bot",
  "persona": "analyst",
  "model": "claude-3-opus-20240229",
  "tools": ["web_search", "calculator"]
}
```

See [First Agent](../getting-started/first-agent.md) for a complete walkthrough.
