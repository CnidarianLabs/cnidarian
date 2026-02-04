/**
 * OllamaEmbedder Tests
 *
 * Tests for the Ollama embedding provider.
 * Integration tests require a running Ollama instance.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OllamaEmbedder } from '../src/embedders/ollama.js';

// ============================================================================
// Unit Tests (with mocked fetch)
// ============================================================================

describe('OllamaEmbedder Unit Tests', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    // Mock fetch for unit tests
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('uses default host and model', () => {
      const embedder = new OllamaEmbedder();
      // Internal state isn't exposed, but we can verify it works
      expect(embedder).toBeDefined();
    });

    it('accepts custom host', () => {
      const embedder = new OllamaEmbedder({ host: 'http://custom:11434' });
      expect(embedder).toBeDefined();
    });

    it('accepts custom model', () => {
      const embedder = new OllamaEmbedder({ model: 'mxbai-embed-large' });
      expect(embedder).toBeDefined();
    });

    it('accepts both custom host and model', () => {
      const embedder = new OllamaEmbedder({
        host: 'http://custom:11434',
        model: 'mxbai-embed-large',
      });
      expect(embedder).toBeDefined();
    });
  });

  describe('embed()', () => {
    it('calls Ollama API with correct parameters', async () => {
      const mockEmbedding = new Array(1536).fill(0.1);
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ embedding: mockEmbedding }),
      });

      const embedder = new OllamaEmbedder({
        host: 'http://localhost:11434',
        model: 'nomic-embed-text',
      });

      await embedder.embed('Test text');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/embeddings',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'nomic-embed-text',
            prompt: 'Test text',
          }),
        }
      );
    });

    it('returns embedding from API response', async () => {
      const mockEmbedding = new Array(1536).fill(0.5);
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ embedding: mockEmbedding }),
      });

      const embedder = new OllamaEmbedder();
      const result = await embedder.embed('Test');

      expect(result).toEqual(mockEmbedding);
    });

    it('throws error on API failure', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        text: () => Promise.resolve('Model not found'),
      });

      const embedder = new OllamaEmbedder();

      await expect(embedder.embed('Test')).rejects.toThrow(
        'Ollama embedding failed: Model not found'
      );
    });

    it('throws error on network failure', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Connection refused'));

      const embedder = new OllamaEmbedder();

      await expect(embedder.embed('Test')).rejects.toThrow('Connection refused');
    });

    it('handles empty response embedding', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ embedding: [] }),
      });

      const embedder = new OllamaEmbedder();
      const result = await embedder.embed('Test');

      expect(result).toEqual([]);
    });
  });
});

// ============================================================================
// Integration Tests (require running Ollama)
// ============================================================================

describe('OllamaEmbedder Integration Tests', async () => {
  // Check if Ollama is available
  let ollamaAvailable = false;

  try {
    const response = await fetch('http://127.0.0.1:11434/api/tags', {
      signal: AbortSignal.timeout(2000),
    });
    ollamaAvailable = response.ok;
  } catch {
    ollamaAvailable = false;
  }

  if (!ollamaAvailable) {
    it.skip('Ollama not available - skipping integration tests', () => {});
    return;
  }

  // Check if embedding model is available
  let modelAvailable = false;
  const modelName = 'nomic-embed-text';

  try {
    const response = await fetch('http://127.0.0.1:11434/api/tags');
    const data = (await response.json()) as { models: Array<{ name: string }> };
    modelAvailable = data.models?.some((m) => m.name.includes(modelName)) ?? false;
  } catch {
    modelAvailable = false;
  }

  if (!modelAvailable) {
    it.skip(`Model ${modelName} not available - skipping integration tests. Run: ollama pull ${modelName}`, () => {});
    return;
  }

  const embedder = new OllamaEmbedder({ model: modelName });

  it('generates embedding for text', async () => {
    const embedding = await embedder.embed('Hello world');

    expect(Array.isArray(embedding)).toBe(true);
    expect(embedding.length).toBeGreaterThan(0);
    expect(embedding.every((v) => typeof v === 'number')).toBe(true);
  });

  it('generates consistent embeddings for same input', async () => {
    const emb1 = await embedder.embed('Consistent test');
    const emb2 = await embedder.embed('Consistent test');

    expect(emb1).toEqual(emb2);
  });

  it('generates different embeddings for different inputs', async () => {
    const emb1 = await embedder.embed('First text');
    const emb2 = await embedder.embed('Completely different text');

    const identical = emb1.every((v, i) => v === emb2[i]);
    expect(identical).toBe(false);
  });

  it('handles unicode and special characters', async () => {
    const embedding = await embedder.embed('日本語 🎉 émojis');

    expect(Array.isArray(embedding)).toBe(true);
    expect(embedding.length).toBeGreaterThan(0);
  });

  it('handles long text', async () => {
    const longText = 'This is a test sentence. '.repeat(100);
    const embedding = await embedder.embed(longText);

    expect(Array.isArray(embedding)).toBe(true);
    expect(embedding.length).toBeGreaterThan(0);
  });
});
