import type { EmbeddingProvider } from '../client.js';

/**
 * Mock embedding provider for testing
 * Generates deterministic embeddings based on content hash
 */
export class MockEmbedder implements EmbeddingProvider {
  private dimensions: number;

  constructor(dimensions: number = 1536) {
    this.dimensions = dimensions;
  }

  async embed(text: string): Promise<number[]> {
    // Generate deterministic embedding based on text content
    // This allows similar texts to have similar embeddings for testing
    const embedding = new Array(this.dimensions).fill(0);

    // Simple hash-based embedding generation
    const words = text.toLowerCase().split(/\s+/);

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const hash = this.hashString(word);

      // Distribute word influence across embedding dimensions
      for (let j = 0; j < this.dimensions; j++) {
        const index = (hash + j * 31) % this.dimensions;
        embedding[index] += Math.sin(hash + j) * (1 / (i + 1));
      }
    }

    // Normalize to unit vector
    const magnitude = Math.sqrt(
      embedding.reduce((sum, val) => sum + val * val, 0)
    );

    if (magnitude > 0) {
      for (let i = 0; i < this.dimensions; i++) {
        embedding[i] /= magnitude;
      }
    }

    return embedding;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
}
