import { describe, it, expect, vi } from 'vitest';
import { MemoryClient, type EmbeddingProvider } from '../src/client.js';

// Mock database for unit tests
const createMockDb = () => {
  const data = {
    memories: [] as any[],
    sessions: [] as any[],
    checkpoints: [] as any[],
  };

  return {
    insert: vi.fn().mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockImplementation(() => {
          const lastInsert = data.memories[data.memories.length - 1];
          return Promise.resolve([lastInsert]);
        }),
      }),
    }),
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
          returning: vi.fn().mockResolvedValue([{}]),
        }),
      }),
    }),
    delete: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue({ rowCount: 1 }),
    }),
    _data: data,
  };
};

// Mock embedder
const createMockEmbedder = (): EmbeddingProvider => ({
  embed: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
});

describe('MemoryClient', () => {
  describe('store', () => {
    it('rejects empty content', async () => {
      const db = createMockDb();
      const embedder = createMockEmbedder();
      const client = new MemoryClient({ db: db as any, embedder });

      await expect(
        client.store({ agentId: 'test', content: '' })
      ).rejects.toThrow('Content cannot be empty');

      await expect(
        client.store({ agentId: 'test', content: '   ' })
      ).rejects.toThrow('Content cannot be empty');
    });

    it('generates embedding for content', async () => {
      const db = createMockDb();
      const embedder = createMockEmbedder();
      const client = new MemoryClient({ db: db as any, embedder });

      // Mock the insert chain to return a memory
      db.insert.mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            {
              id: 'mem-1',
              agentId: 'test',
              content: 'Test memory',
              tier: 'short_term',
              embedding: new Array(1536).fill(0.1),
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ]),
        }),
      });

      const memory = await client.store({
        agentId: 'test',
        content: 'Test memory',
      });

      expect(embedder.embed).toHaveBeenCalledWith('Test memory');
      expect(memory.id).toBe('mem-1');
      expect(memory.embedding).toHaveLength(1536);
    });

    it('uses default tier of short_term', async () => {
      const db = createMockDb();
      const embedder = createMockEmbedder();
      const client = new MemoryClient({ db: db as any, embedder });

      db.insert.mockReturnValue({
        values: vi.fn().mockImplementation((values) => {
          expect(values.tier).toBe('short_term');
          return {
            returning: vi.fn().mockResolvedValue([{ ...values, id: 'mem-1' }]),
          };
        }),
      });

      await client.store({ agentId: 'test', content: 'Test' });
    });
  });

  describe('search', () => {
    it('embeds query before searching', async () => {
      const db = createMockDb();
      const embedder = createMockEmbedder();
      const client = new MemoryClient({ db: db as any, embedder });

      await client.search({ agentId: 'test', query: 'test query' });

      expect(embedder.embed).toHaveBeenCalledWith('test query');
    });
  });

  describe('hybridSearch', () => {
    it('embeds query before searching', async () => {
      const db = createMockDb();
      const embedder = createMockEmbedder();
      const client = new MemoryClient({ db: db as any, embedder });

      await client.hybridSearch({
        agentId: 'test',
        query: 'test query',
        keywords: ['important'],
      });

      expect(embedder.embed).toHaveBeenCalledWith('test query');
    });
  });
});
