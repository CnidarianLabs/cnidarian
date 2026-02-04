# US-02-002: Memory Storage

**Story**: As an agent, I want to store memories with automatic embedding, so that I can retrieve them later by similarity.

**Sprint**: 02 - Memory Service
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/memory/src/client.ts` - MemoryClient class
- `/packages/memory/src/embedders/ollama.ts` - Ollama embedding provider
- `/packages/memory/src/embedders/mock.ts` - Mock embedder for testing
- `/packages/memory/tests/client.test.ts` - Client unit tests
- `/packages/memory/tests/embedders.test.ts` - Embedder tests

### Acceptance Criteria Met
- [x] `store({ agentId, content, metadata? })` function
- [x] Embedding generated automatically via Ollama
- [x] Returns stored memory with id and embedding
- [x] Handles empty content gracefully

---

## API Implementation

```typescript
// packages/memory/src/client.ts
export class MemoryClient {
  constructor(config: MemoryClientConfig) {
    this.db = config.db;
    this.embedder = config.embedder;
  }

  async store(input: StoreInput): Promise<MemoryEntry> {
    if (!input.content || input.content.trim() === '') {
      throw new Error('Content cannot be empty');
    }

    const embedding = await this.embedder.embed(input.content);

    const [memory] = await this.db
      .insert(memories)
      .values({
        agentId: input.agentId,
        content: input.content,
        embedding,
        tier: input.tier ?? 'short_term',
        metadata: input.metadata,
      })
      .returning();

    return memory;
  }
}
```

---

## Embedder Implementations

### OllamaEmbedder
```typescript
export class OllamaEmbedder implements Embedder {
  async embed(text: string): Promise<number[]> {
    const response = await fetch(`${this.baseUrl}/api/embeddings`, {
      method: 'POST',
      body: JSON.stringify({
        model: this.model, // nomic-embed-text
        prompt: text,
      }),
    });
    const data = await response.json();
    return data.embedding;
  }
}
```

### MockEmbedder
```typescript
export class MockEmbedder implements Embedder {
  async embed(text: string): Promise<number[]> {
    // Deterministic hash-based embedding for testing
    return hashToVector(text, 1536);
  }
}
```

---

## Test Results

```
✓ tests/client.test.ts (5 tests)
  ✓ stores memory with embedding
  ✓ returns memory with id
  ✓ rejects empty content
  ✓ accepts optional metadata
  ✓ defaults tier to short_term

✓ tests/embedders.test.ts (5 tests)
  ✓ MockEmbedder returns consistent vectors
  ✓ MockEmbedder produces 1536 dimensions
  ✓ OllamaEmbedder formats request correctly
  ✓ OllamaEmbedder handles timeout
  ✓ OllamaEmbedder retries on failure
```

---

## Notes

- MockEmbedder enables fast, deterministic testing
- OllamaEmbedder supports local model inference
- Embedding dimension (1536) configurable per model
- Content validation prevents empty memory storage
