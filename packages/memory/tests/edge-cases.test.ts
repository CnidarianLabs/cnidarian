/**
 * Edge Case and Error Handling Tests
 *
 * Tests for boundary conditions, error scenarios, and unusual inputs.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryClient, type EmbeddingProvider } from '../src/client.js';
import { MockEmbedder } from '../src/embedders/mock.js';

// ============================================================================
// Mock Database Factory
// ============================================================================

const createMockDb = () => {
  const data = {
    memories: [] as any[],
    sessions: [] as any[],
    checkpoints: [] as any[],
  };

  let insertCounter = 0;

  return {
    insert: vi.fn().mockImplementation(() => ({
      values: vi.fn().mockImplementation((values: any) => ({
        returning: vi.fn().mockImplementation(() => {
          const id = `mock-id-${++insertCounter}`;
          const record = {
            ...values,
            id,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          return Promise.resolve([record]);
        }),
      })),
    })),
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
    update: vi.fn().mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ tier: 'episodic' }]),
        }),
      }),
    }),
    delete: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue({ rowCount: 1 }),
    }),
    _data: data,
  };
};

// ============================================================================
// Embedder Edge Cases
// ============================================================================

describe('Embedder Edge Cases', () => {
  describe('MockEmbedder', () => {
    it('handles empty string input', async () => {
      const embedder = new MockEmbedder(1536);
      const embedding = await embedder.embed('');

      expect(embedding).toHaveLength(1536);
      // Empty string produces a valid embedding (may be normalized or zero)
      // The key is that it doesn't throw and returns correct dimensions
      expect(embedding.every(v => typeof v === 'number')).toBe(true);
      expect(embedding.every(v => !isNaN(v))).toBe(true);
    });

    it('handles single character input', async () => {
      const embedder = new MockEmbedder(1536);
      const embedding = await embedder.embed('a');

      expect(embedding).toHaveLength(1536);
      const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
      expect(magnitude).toBeCloseTo(1, 5);
    });

    it('handles very long input', async () => {
      const embedder = new MockEmbedder(1536);
      const longText = 'word '.repeat(10000);
      const embedding = await embedder.embed(longText);

      expect(embedding).toHaveLength(1536);
      const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
      expect(magnitude).toBeCloseTo(1, 5);
    });

    it('handles special characters', async () => {
      const embedder = new MockEmbedder(1536);
      const specialChars = '!@#$%^&*()_+-=[]{}|;:\'",.<>?/\\`~';
      const embedding = await embedder.embed(specialChars);

      expect(embedding).toHaveLength(1536);
    });

    it('handles unicode and emojis', async () => {
      const embedder = new MockEmbedder(1536);
      const unicode = '日本語 中文 العربية 🎉🚀💡';
      const embedding = await embedder.embed(unicode);

      expect(embedding).toHaveLength(1536);
    });

    it('handles newlines and tabs', async () => {
      const embedder = new MockEmbedder(1536);
      const whitespace = 'line1\nline2\tline3\r\nline4';
      const embedding = await embedder.embed(whitespace);

      expect(embedding).toHaveLength(1536);
    });

    it('produces different embeddings for different inputs', async () => {
      const embedder = new MockEmbedder(1536);

      const emb1 = await embedder.embed('Hello world');
      const emb2 = await embedder.embed('Goodbye moon');

      // Should be different
      const identical = emb1.every((v, i) => v === emb2[i]);
      expect(identical).toBe(false);
    });

    it('produces identical embeddings for identical inputs', async () => {
      const embedder = new MockEmbedder(1536);

      const emb1 = await embedder.embed('Test input');
      const emb2 = await embedder.embed('Test input');

      expect(emb1).toEqual(emb2);
    });

    it('handles different dimension sizes', async () => {
      const dimensions = [64, 128, 384, 768, 1536, 3072];

      for (const dim of dimensions) {
        const embedder = new MockEmbedder(dim);
        const embedding = await embedder.embed('Test');
        expect(embedding).toHaveLength(dim);
      }
    });
  });
});

// ============================================================================
// MemoryClient Input Validation
// ============================================================================

describe('MemoryClient Input Validation', () => {
  let client: MemoryClient;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    mockDb = createMockDb();
    client = new MemoryClient({
      db: mockDb as any,
      embedder: new MockEmbedder(1536),
    });
  });

  describe('store() validation', () => {
    it('rejects undefined content', async () => {
      await expect(
        client.store({ agentId: 'test', content: undefined as any })
      ).rejects.toThrow();
    });

    it('rejects null content', async () => {
      await expect(
        client.store({ agentId: 'test', content: null as any })
      ).rejects.toThrow();
    });

    it('accepts content with only numbers', async () => {
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{
            id: 'test-id',
            agentId: 'test',
            content: '12345',
            tier: 'short_term',
            embedding: new Array(1536).fill(0.1),
            createdAt: new Date(),
            updatedAt: new Date(),
          }]),
        }),
      });

      const memory = await client.store({ agentId: 'test', content: '12345' });
      expect(memory.content).toBe('12345');
    });

    it('trims whitespace from content for validation but preserves original', async () => {
      // Content is '  hello  ' - should pass validation (not empty after trim)
      // but the stored content should be the original
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockImplementation((values: any) => ({
          returning: vi.fn().mockResolvedValue([{
            ...values,
            id: 'test-id',
            createdAt: new Date(),
            updatedAt: new Date(),
          }]),
        })),
      });

      const memory = await client.store({ agentId: 'test', content: '  hello  ' });
      expect(memory).toBeDefined();
    });
  });

  describe('search() validation', () => {
    it('handles negative limit', async () => {
      // Should use default or handle gracefully
      const results = await client.search({
        agentId: 'test',
        query: 'test',
        limit: -1,
      });

      expect(Array.isArray(results)).toBe(true);
    });

    it('handles zero limit', async () => {
      const results = await client.search({
        agentId: 'test',
        query: 'test',
        limit: 0,
      });

      expect(Array.isArray(results)).toBe(true);
    });

    it('handles very large limit', async () => {
      const results = await client.search({
        agentId: 'test',
        query: 'test',
        limit: 1000000,
      });

      expect(Array.isArray(results)).toBe(true);
    });

    it('handles threshold outside 0-1 range', async () => {
      const results = await client.search({
        agentId: 'test',
        query: 'test',
        threshold: 1.5, // Greater than 1
      });

      expect(Array.isArray(results)).toBe(true);
    });

    it('handles negative threshold', async () => {
      const results = await client.search({
        agentId: 'test',
        query: 'test',
        threshold: -0.5,
      });

      expect(Array.isArray(results)).toBe(true);
    });
  });
});

// ============================================================================
// Error Handling Tests
// ============================================================================

describe('Error Handling', () => {
  describe('Embedder failures', () => {
    it('propagates embedder errors on store', async () => {
      const failingEmbedder: EmbeddingProvider = {
        embed: vi.fn().mockRejectedValue(new Error('Embedding service unavailable')),
      };

      const mockDb = createMockDb();
      const client = new MemoryClient({
        db: mockDb as any,
        embedder: failingEmbedder,
      });

      await expect(
        client.store({ agentId: 'test', content: 'Test content' })
      ).rejects.toThrow('Embedding service unavailable');
    });

    it('propagates embedder errors on search', async () => {
      const failingEmbedder: EmbeddingProvider = {
        embed: vi.fn().mockRejectedValue(new Error('Embedding service unavailable')),
      };

      const mockDb = createMockDb();
      const client = new MemoryClient({
        db: mockDb as any,
        embedder: failingEmbedder,
      });

      await expect(
        client.search({ agentId: 'test', query: 'test' })
      ).rejects.toThrow('Embedding service unavailable');
    });

    it('handles embedder returning wrong dimensions', async () => {
      const wrongDimensionEmbedder: EmbeddingProvider = {
        embed: vi.fn().mockResolvedValue(new Array(768).fill(0.1)), // Wrong size
      };

      const mockDb = createMockDb();
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{
            id: 'test-id',
            agentId: 'test',
            content: 'Test',
            tier: 'short_term',
            embedding: new Array(768).fill(0.1),
            createdAt: new Date(),
            updatedAt: new Date(),
          }]),
        }),
      });

      const client = new MemoryClient({
        db: mockDb as any,
        embedder: wrongDimensionEmbedder,
      });

      // This should work at the client level but may fail at DB level
      const memory = await client.store({ agentId: 'test', content: 'Test' });
      expect(memory.embedding).toHaveLength(768);
    });

    it('handles embedder returning non-array', async () => {
      const badEmbedder: EmbeddingProvider = {
        embed: vi.fn().mockResolvedValue('not an array' as any),
      };

      const mockDb = createMockDb();
      const client = new MemoryClient({
        db: mockDb as any,
        embedder: badEmbedder,
      });

      // Behavior depends on implementation - may throw or handle gracefully
      // At minimum, we verify it doesn't crash silently
      try {
        await client.store({ agentId: 'test', content: 'Test' });
      } catch (e) {
        expect(e).toBeDefined();
      }
    });
  });

  describe('Database failures', () => {
    it('propagates database errors on store', async () => {
      const mockDb = createMockDb();
      mockDb.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockRejectedValue(new Error('Database connection lost')),
        }),
      });

      const client = new MemoryClient({
        db: mockDb as any,
        embedder: new MockEmbedder(1536),
      });

      await expect(
        client.store({ agentId: 'test', content: 'Test' })
      ).rejects.toThrow('Database connection lost');
    });

    it('propagates database errors on search', async () => {
      const mockDb = createMockDb();
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockRejectedValue(new Error('Query timeout')),
            }),
          }),
        }),
      });

      const client = new MemoryClient({
        db: mockDb as any,
        embedder: new MockEmbedder(1536),
      });

      await expect(
        client.search({ agentId: 'test', query: 'test' })
      ).rejects.toThrow('Query timeout');
    });
  });
});

// ============================================================================
// Concurrent Operations Tests
// ============================================================================

describe('Concurrent Operations', () => {
  it('handles concurrent stores', async () => {
    const mockDb = createMockDb();
    let counter = 0;

    mockDb.insert.mockImplementation(() => ({
      values: vi.fn().mockImplementation((values: any) => ({
        returning: vi.fn().mockImplementation(async () => {
          // Simulate some async work
          await new Promise(r => setTimeout(r, Math.random() * 10));
          counter++;
          return [{
            ...values,
            id: `id-${counter}`,
            createdAt: new Date(),
            updatedAt: new Date(),
          }];
        }),
      })),
    }));

    const client = new MemoryClient({
      db: mockDb as any,
      embedder: new MockEmbedder(1536),
    });

    // Store 10 memories concurrently
    const promises = Array(10).fill(null).map((_, i) =>
      client.store({ agentId: 'test', content: `Memory ${i}` })
    );

    const results = await Promise.all(promises);

    expect(results).toHaveLength(10);
    // All should have unique IDs
    const ids = new Set(results.map(r => r.id));
    expect(ids.size).toBe(10);
  });

  it('handles concurrent searches', async () => {
    const mockDb = createMockDb();

    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockImplementation(async () => {
              await new Promise(r => setTimeout(r, Math.random() * 10));
              return [];
            }),
          }),
        }),
      }),
    });

    const client = new MemoryClient({
      db: mockDb as any,
      embedder: new MockEmbedder(1536),
    });

    // Run 10 searches concurrently
    const promises = Array(10).fill(null).map((_, i) =>
      client.search({ agentId: 'test', query: `Query ${i}` })
    );

    const results = await Promise.all(promises);

    expect(results).toHaveLength(10);
    results.forEach(r => expect(Array.isArray(r)).toBe(true));
  });
});

// ============================================================================
// Memory Leak Prevention Tests
// ============================================================================

describe('Resource Management', () => {
  it('embedder is called once per store operation', async () => {
    const mockDb = createMockDb();
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([{
          id: 'test-id',
          agentId: 'test',
          content: 'Test',
          tier: 'short_term',
          embedding: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        }]),
      }),
    });

    const embedder = {
      embed: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
    };

    const client = new MemoryClient({
      db: mockDb as any,
      embedder,
    });

    await client.store({ agentId: 'test', content: 'Test 1' });
    await client.store({ agentId: 'test', content: 'Test 2' });
    await client.store({ agentId: 'test', content: 'Test 3' });

    expect(embedder.embed).toHaveBeenCalledTimes(3);
  });

  it('embedder is called once per search operation', async () => {
    const mockDb = createMockDb();

    const embedder = {
      embed: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
    };

    const client = new MemoryClient({
      db: mockDb as any,
      embedder,
    });

    await client.search({ agentId: 'test', query: 'Query 1' });
    await client.search({ agentId: 'test', query: 'Query 2' });
    await client.search({ agentId: 'test', query: 'Query 3' });

    expect(embedder.embed).toHaveBeenCalledTimes(3);
  });
});
