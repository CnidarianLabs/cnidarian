/**
 * Tests for Memory Bank MCP integration
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  MemoryBank,
  MEMORY_BANK_CONFIG,
  createMemoryBank,
  setupMemoryBank,
  syncMemoryToBank,
} from '../../src/mcp/memory-bank.js';
import { MCPClient } from '../../src/mcp/client.js';

// Mock the MCP client
vi.mock('../../src/mcp/client.js', () => ({
  MCPClient: vi.fn().mockImplementation(() => ({
    connect: vi.fn().mockResolvedValue({
      name: 'memory-bank',
      status: 'connected',
      tools: [
        { name: 'memory-bank/write_memory', originalName: 'write_memory' },
        { name: 'memory-bank/read_memory', originalName: 'read_memory' },
        { name: 'memory-bank/search_memory', originalName: 'search_memory' },
        { name: 'memory-bank/list_memories', originalName: 'list_memories' },
        { name: 'memory-bank/delete_memory', originalName: 'delete_memory' },
      ],
      resources: [],
      prompts: [],
    }),
    disconnect: vi.fn().mockResolvedValue(undefined),
    callTool: vi.fn().mockImplementation(async (toolName: string, args: unknown) => {
      if (toolName === 'memory-bank/write_memory') {
        return { content: [{ type: 'text', text: 'OK' }], isError: false };
      }
      if (toolName === 'memory-bank/read_memory') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                value: 'test value',
                metadata: { foo: 'bar' },
                createdAt: '2026-01-01T00:00:00Z',
              }),
            },
          ],
          isError: false,
        };
      }
      if (toolName === 'memory-bank/search_memory') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify([
                { key: 'key1', value: 'value1', score: 0.9 },
                { key: 'key2', value: 'value2', score: 0.8 },
              ]),
            },
          ],
          isError: false,
        };
      }
      if (toolName === 'memory-bank/list_memories') {
        return {
          content: [{ type: 'text', text: JSON.stringify(['key1', 'key2', 'key3']) }],
          isError: false,
        };
      }
      if (toolName === 'memory-bank/delete_memory') {
        return { content: [{ type: 'text', text: 'OK' }], isError: false };
      }
      throw new Error(`Unknown tool: ${toolName}`);
    }),
    isConnected: vi.fn().mockReturnValue(true),
  })),
}));

describe('MemoryBank', () => {
  let memoryBank: MemoryBank;

  beforeEach(() => {
    vi.clearAllMocks();
    memoryBank = new MemoryBank();
  });

  afterEach(async () => {
    if (memoryBank.isReady()) {
      await memoryBank.disconnect();
    }
  });

  describe('connect', () => {
    it('connects to memory bank server', async () => {
      await memoryBank.connect();

      expect(memoryBank.isReady()).toBe(true);
    });

    it('uses custom storage path', async () => {
      const mockClient = memoryBank.getMCPClient();
      await memoryBank.connect({ storagePath: '/custom/path' });

      expect(mockClient.connect).toHaveBeenCalledWith(
        expect.objectContaining({
          env: expect.objectContaining({
            MEMORY_BANK_PATH: '/custom/path',
          }),
        })
      );
    });

    it('does not reconnect if already connected', async () => {
      await memoryBank.connect();
      await memoryBank.connect();

      const mockClient = memoryBank.getMCPClient();
      expect(mockClient.connect).toHaveBeenCalledTimes(1);
    });
  });

  describe('disconnect', () => {
    it('disconnects from memory bank server', async () => {
      await memoryBank.connect();
      await memoryBank.disconnect();

      expect(memoryBank.isReady()).toBe(false);
    });

    it('does nothing if not connected', async () => {
      await memoryBank.disconnect();

      const mockClient = memoryBank.getMCPClient();
      expect(mockClient.disconnect).not.toHaveBeenCalled();
    });
  });

  describe('write', () => {
    it('writes memory to bank', async () => {
      await memoryBank.connect();
      await memoryBank.write('test-key', 'test-value');

      const mockClient = memoryBank.getMCPClient();
      expect(mockClient.callTool).toHaveBeenCalledWith('memory-bank/write_memory', {
        key: 'test-key',
        value: 'test-value',
        metadata: {},
      });
    });

    it('writes memory with metadata', async () => {
      await memoryBank.connect();
      await memoryBank.write('test-key', 'test-value', { category: 'test' });

      const mockClient = memoryBank.getMCPClient();
      expect(mockClient.callTool).toHaveBeenCalledWith('memory-bank/write_memory', {
        key: 'test-key',
        value: 'test-value',
        metadata: { category: 'test' },
      });
    });

    it('throws if not connected', async () => {
      await expect(memoryBank.write('key', 'value')).rejects.toThrow('not connected');
    });
  });

  describe('read', () => {
    it('reads memory from bank', async () => {
      await memoryBank.connect();
      const entry = await memoryBank.read('test-key');

      expect(entry).not.toBeNull();
      expect(entry?.key).toBe('test-key');
      expect(entry?.value).toBe('test value');
      expect(entry?.metadata).toEqual({ foo: 'bar' });
    });

    it('returns null for non-existent key', async () => {
      await memoryBank.connect();

      // Mock error response
      const mockClient = memoryBank.getMCPClient();
      (mockClient.callTool as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Not found')
      );

      const entry = await memoryBank.read('non-existent');

      expect(entry).toBeNull();
    });

    it('throws if not connected', async () => {
      await expect(memoryBank.read('key')).rejects.toThrow('not connected');
    });
  });

  describe('search', () => {
    it('searches memories by query', async () => {
      await memoryBank.connect();
      const results = await memoryBank.search('test query');

      expect(results).toHaveLength(2);
      expect(results[0].key).toBe('key1');
      expect(results[0].score).toBe(0.9);
    });

    it('uses custom limit', async () => {
      await memoryBank.connect();
      await memoryBank.search('test query', 5);

      const mockClient = memoryBank.getMCPClient();
      expect(mockClient.callTool).toHaveBeenCalledWith('memory-bank/search_memory', {
        query: 'test query',
        limit: 5,
      });
    });

    it('returns empty array on error', async () => {
      await memoryBank.connect();

      const mockClient = memoryBank.getMCPClient();
      (mockClient.callTool as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        content: [],
        isError: true,
      });

      const results = await memoryBank.search('test query');

      expect(results).toEqual([]);
    });

    it('throws if not connected', async () => {
      await expect(memoryBank.search('query')).rejects.toThrow('not connected');
    });
  });

  describe('list', () => {
    it('lists all memory keys', async () => {
      await memoryBank.connect();
      const keys = await memoryBank.list();

      expect(keys).toEqual(['key1', 'key2', 'key3']);
    });

    it('returns empty array on error', async () => {
      await memoryBank.connect();

      const mockClient = memoryBank.getMCPClient();
      (mockClient.callTool as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        content: [],
        isError: true,
      });

      const keys = await memoryBank.list();

      expect(keys).toEqual([]);
    });

    it('throws if not connected', async () => {
      await expect(memoryBank.list()).rejects.toThrow('not connected');
    });
  });

  describe('delete', () => {
    it('deletes memory from bank', async () => {
      await memoryBank.connect();
      const result = await memoryBank.delete('test-key');

      expect(result).toBe(true);
      const mockClient = memoryBank.getMCPClient();
      expect(mockClient.callTool).toHaveBeenCalledWith('memory-bank/delete_memory', {
        key: 'test-key',
      });
    });

    it('returns false on error', async () => {
      await memoryBank.connect();

      const mockClient = memoryBank.getMCPClient();
      (mockClient.callTool as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Not found')
      );

      const result = await memoryBank.delete('non-existent');

      expect(result).toBe(false);
    });

    it('throws if not connected', async () => {
      await expect(memoryBank.delete('key')).rejects.toThrow('not connected');
    });
  });

  describe('isReady', () => {
    it('returns false when not connected', () => {
      expect(memoryBank.isReady()).toBe(false);
    });

    it('returns true when connected', async () => {
      await memoryBank.connect();

      expect(memoryBank.isReady()).toBe(true);
    });
  });

  describe('getMCPClient', () => {
    it('returns the underlying MCP client', () => {
      const client = memoryBank.getMCPClient();

      expect(client).toBeDefined();
    });
  });
});

describe('MEMORY_BANK_CONFIG', () => {
  it('has correct default values', () => {
    expect(MEMORY_BANK_CONFIG.name).toBe('memory-bank');
    expect(MEMORY_BANK_CONFIG.command).toBe('npx');
    expect(MEMORY_BANK_CONFIG.args).toContain('-y');
    expect(MEMORY_BANK_CONFIG.autoConnect).toBe(true);
  });
});

describe('createMemoryBank', () => {
  it('creates a memory bank instance', () => {
    const mb = createMemoryBank('/project/path');

    expect(mb).toBeInstanceOf(MemoryBank);
  });
});

describe('setupMemoryBank', () => {
  it('creates and connects memory bank', async () => {
    const mb = await setupMemoryBank('/project/path');

    expect(mb.isReady()).toBe(true);
    await mb.disconnect();
  });
});

describe('syncMemoryToBank', () => {
  it('syncs memories from client to bank', async () => {
    const mockMemoryClient = {
      search: vi.fn().mockResolvedValue([
        { id: 'mem-1', content: 'Memory 1', metadata: { type: 'note' } },
        { id: 'mem-2', content: 'Memory 2', metadata: { type: 'fact' } },
      ]),
    };

    const memoryBank = new MemoryBank();
    await memoryBank.connect();

    const synced = await syncMemoryToBank(mockMemoryClient, memoryBank, 'agent-123');

    expect(synced).toBe(2);
    expect(mockMemoryClient.search).toHaveBeenCalledWith({
      agentId: 'agent-123',
      limit: 100,
      tier: 'semantic',
    });

    await memoryBank.disconnect();
  });

  it('continues on individual write failures', async () => {
    const mockMemoryClient = {
      search: vi.fn().mockResolvedValue([
        { id: 'mem-1', content: 'Memory 1' },
        { id: 'mem-2', content: 'Memory 2' },
        { id: 'mem-3', content: 'Memory 3' },
      ]),
    };

    const memoryBank = new MemoryBank();
    await memoryBank.connect();

    // Make second write fail
    const mockClient = memoryBank.getMCPClient();
    let callCount = 0;
    (mockClient.callTool as ReturnType<typeof vi.fn>).mockImplementation(async () => {
      callCount++;
      if (callCount === 2) {
        throw new Error('Write failed');
      }
      return { content: [{ type: 'text', text: 'OK' }], isError: false };
    });

    const synced = await syncMemoryToBank(mockMemoryClient, memoryBank, 'agent-123');

    // Should sync 2 out of 3 (first and third succeed, second fails)
    expect(synced).toBe(2);

    await memoryBank.disconnect();
  });
});
