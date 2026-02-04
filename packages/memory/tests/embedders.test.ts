import { describe, it, expect } from 'vitest';
import { MockEmbedder } from '../src/embedders/mock.js';

describe('MockEmbedder', () => {
  it('generates embedding with correct dimensions', async () => {
    const embedder = new MockEmbedder(1536);
    const embedding = await embedder.embed('Hello world');

    expect(embedding).toHaveLength(1536);
  });

  it('generates normalized embeddings', async () => {
    const embedder = new MockEmbedder(1536);
    const embedding = await embedder.embed('Test content');

    // Calculate magnitude
    const magnitude = Math.sqrt(
      embedding.reduce((sum, val) => sum + val * val, 0)
    );

    // Should be approximately 1 (unit vector)
    expect(magnitude).toBeCloseTo(1, 5);
  });

  it('generates deterministic embeddings', async () => {
    const embedder = new MockEmbedder(1536);

    const embedding1 = await embedder.embed('Same text');
    const embedding2 = await embedder.embed('Same text');

    expect(embedding1).toEqual(embedding2);
  });

  it('generates similar embeddings for similar text', async () => {
    const embedder = new MockEmbedder(1536);

    const embedding1 = await embedder.embed('The weather is sunny today');
    const embedding2 = await embedder.embed('Today the weather is sunny');
    const embedding3 = await embedder.embed('Cats are fluffy animals');

    // Cosine similarity helper
    const cosineSim = (a: number[], b: number[]) => {
      const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
      const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
      const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
      return dot / (magA * magB);
    };

    const sim12 = cosineSim(embedding1, embedding2);
    const sim13 = cosineSim(embedding1, embedding3);

    // Similar texts should have higher similarity
    expect(sim12).toBeGreaterThan(sim13);
  });

  it('supports custom dimensions', async () => {
    const embedder = new MockEmbedder(384);
    const embedding = await embedder.embed('Test');

    expect(embedding).toHaveLength(384);
  });
});
