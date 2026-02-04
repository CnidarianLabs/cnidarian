# Memory Configuration

## Memory Tiers

| Tier | Retention | Use Case |
|------|-----------|----------|
| `short_term` | Session only | Recent context |
| `episodic` | Permanent | Session summaries |
| `semantic` | Permanent | Extracted facts |

## Search Configuration

```typescript
const results = await memory.search(agentId, query, {
  tier: 'semantic',
  limit: 10,
  minRelevance: 0.7,
});
```

## Hybrid Search

Combine vector similarity with keyword filtering:

```typescript
const results = await memory.hybridSearch(agentId, query, {
  keywords: ['typescript', 'react'],
  dateRange: { start: '2026-01-01' },
});
```

## Embedding Providers

| Provider | Dimensions | Speed |
|----------|------------|-------|
| Ollama | 384-4096 | Fast (local) |
| OpenAI | 1536 | Medium |

See [@cnidarian/memory](../packages/memory.md) for implementation details.
