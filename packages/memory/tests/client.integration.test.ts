/**
 * Integration Tests for MemoryClient
 *
 * These tests require a running PostgreSQL instance with pgvector.
 * Run: docker-compose up -d postgres-test
 *
 * Tests are skipped if database is not available.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import {
  isTestDbAvailable,
  getTestDb,
  initTestDb,
  cleanTestDb,
  closeTestDb,
  createTestClient,
  testData,
  randomId,
} from './setup.js';
import { MemoryClient } from '../src/client.js';
import { MockEmbedder } from '../src/embedders/mock.js';

describe('MemoryClient Integration Tests', async () => {
  const dbAvailable = await isTestDbAvailable();

  if (!dbAvailable) {
    it.skip('Database not available - skipping integration tests', () => {});
    return;
  }

  let client: MemoryClient;

  beforeAll(async () => {
    await initTestDb();
    const { db } = await getTestDb();
    client = createTestClient(db);
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await cleanTestDb();
  });

  // ==========================================================================
  // Memory Storage Tests
  // ==========================================================================

  describe('store()', () => {
    it('stores a memory with auto-generated embedding', async () => {
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Test memory content',
      });

      expect(memory.id).toBeDefined();
      expect(memory.agentId).toBe(testData.agents.agent1);
      expect(memory.content).toBe('Test memory content');
      expect(memory.tier).toBe('short_term');
      expect(memory.embedding).toHaveLength(1536);
      expect(memory.createdAt).toBeInstanceOf(Date);
    });

    it('stores memory with custom tier', async () => {
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Important long-term memory',
        tier: 'semantic',
      });

      expect(memory.tier).toBe('semantic');
    });

    it('stores memory with metadata', async () => {
      const metadata = { source: 'user_input', importance: 'high' };
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Memory with metadata',
        metadata,
      });

      expect(memory.metadata).toEqual(metadata);
    });

    it('rejects empty content', async () => {
      await expect(
        client.store({ agentId: testData.agents.agent1, content: '' })
      ).rejects.toThrow('Content cannot be empty');
    });

    it('rejects whitespace-only content', async () => {
      await expect(
        client.store({ agentId: testData.agents.agent1, content: '   \n\t  ' })
      ).rejects.toThrow('Content cannot be empty');
    });

    it('handles very long content', async () => {
      const longContent = 'A'.repeat(10000);
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: longContent,
      });

      expect(memory.content).toBe(longContent);
      expect(memory.content.length).toBe(10000);
    });

    it('handles unicode content', async () => {
      const unicodeContent = '日本語テスト 🎉 émojis and spëcial çharacters';
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: unicodeContent,
      });

      expect(memory.content).toBe(unicodeContent);
    });

    it('handles special SQL characters', async () => {
      const sqlContent = "Content with 'quotes' and \"double quotes\" and -- comments";
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: sqlContent,
      });

      expect(memory.content).toBe(sqlContent);
    });

    it('stores multiple memories for same agent', async () => {
      const memories = await Promise.all([
        client.store({ agentId: testData.agents.agent1, content: 'Memory 1' }),
        client.store({ agentId: testData.agents.agent1, content: 'Memory 2' }),
        client.store({ agentId: testData.agents.agent1, content: 'Memory 3' }),
      ]);

      expect(memories).toHaveLength(3);
      expect(new Set(memories.map(m => m.id)).size).toBe(3); // All unique IDs
    });
  });

  // ==========================================================================
  // Similarity Search Tests
  // ==========================================================================

  describe('search()', () => {
    beforeEach(async () => {
      // Seed test data
      for (const mem of testData.memories) {
        await client.store(mem);
      }
    });

    it('finds similar memories', async () => {
      const results = await client.search({
        agentId: testData.agents.agent1,
        query: 'What is the capital of France?',
        limit: 3,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].content).toContain('Paris');
      expect(results[0].similarity).toBeGreaterThan(0);
    });

    it('returns results sorted by similarity', async () => {
      const results = await client.search({
        agentId: testData.agents.agent1,
        query: 'capital city',
        limit: 5,
      });

      for (let i = 1; i < results.length; i++) {
        expect(results[i - 1].similarity).toBeGreaterThanOrEqual(results[i].similarity);
      }
    });

    it('respects agent_id filter', async () => {
      const results = await client.search({
        agentId: testData.agents.agent1,
        query: 'memory',
        limit: 10,
      });

      results.forEach(r => {
        expect(r.agentId).toBe(testData.agents.agent1);
      });
    });

    it('respects limit parameter', async () => {
      const results = await client.search({
        agentId: testData.agents.agent1,
        query: 'capital',
        limit: 2,
      });

      expect(results.length).toBeLessThanOrEqual(2);
    });

    it('respects threshold parameter', async () => {
      const results = await client.search({
        agentId: testData.agents.agent1,
        query: 'capital',
        threshold: 0.5,
      });

      results.forEach(r => {
        expect(r.similarity).toBeGreaterThanOrEqual(0.5);
      });
    });

    it('filters by tier', async () => {
      // Update one memory to semantic tier
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Semantic tier memory about capitals',
        tier: 'semantic',
      });

      const results = await client.search({
        agentId: testData.agents.agent1,
        query: 'capital',
        tier: 'semantic',
      });

      expect(results.length).toBe(1);
      expect(results[0].tier).toBe('semantic');
    });

    it('returns empty array when no matches', async () => {
      const results = await client.search({
        agentId: 'nonexistent-agent',
        query: 'anything',
      });

      expect(results).toEqual([]);
    });

    it('handles empty query gracefully', async () => {
      // MockEmbedder will still generate an embedding for empty string
      const results = await client.search({
        agentId: testData.agents.agent1,
        query: '',
      });

      expect(Array.isArray(results)).toBe(true);
    });
  });

  // ==========================================================================
  // Hybrid Search Tests
  // ==========================================================================

  describe('hybridSearch()', () => {
    beforeEach(async () => {
      for (const mem of testData.memories) {
        await client.store(mem);
      }
    });

    it('combines vector search with keyword filter', async () => {
      const results = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'What is the capital?',
        keywords: ['Paris'],
      });

      expect(results.length).toBe(1);
      expect(results[0].content).toContain('Paris');
    });

    it('filters by multiple keywords (OR logic)', async () => {
      const results = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        keywords: ['Paris', 'London'],
      });

      expect(results.length).toBe(2);
    });

    it('keyword search is case insensitive', async () => {
      const results = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        keywords: ['PARIS', 'paris', 'Paris'],
      });

      expect(results.length).toBe(1);
    });

    it('filters by date range - after', async () => {
      const pastDate = new Date(Date.now() - 1000);
      const futureDate = new Date(Date.now() + 100000);

      const results = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        after: pastDate,
      });

      expect(results.length).toBeGreaterThan(0);

      const noResults = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        after: futureDate,
      });

      expect(noResults.length).toBe(0);
    });

    it('filters by date range - before', async () => {
      const futureDate = new Date(Date.now() + 100000);
      const pastDate = new Date(Date.now() - 100000);

      const results = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        before: futureDate,
      });

      expect(results.length).toBeGreaterThan(0);

      const noResults = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        before: pastDate,
      });

      expect(noResults.length).toBe(0);
    });

    it('combines all filters', async () => {
      const results = await client.hybridSearch({
        agentId: testData.agents.agent1,
        query: 'capital',
        keywords: ['France'],
        tier: 'short_term',
        after: new Date(Date.now() - 10000),
        before: new Date(Date.now() + 10000),
        limit: 5,
        threshold: 0.1,
      });

      expect(results.length).toBe(1);
      expect(results[0].content).toContain('France');
    });
  });

  // ==========================================================================
  // Memory Retrieval Tests
  // ==========================================================================

  describe('getMemory()', () => {
    it('retrieves memory by ID', async () => {
      const stored = await client.store({
        agentId: testData.agents.agent1,
        content: 'Test memory',
      });

      const retrieved = await client.getMemory(stored.id);

      expect(retrieved).not.toBeNull();
      expect(retrieved!.id).toBe(stored.id);
      expect(retrieved!.content).toBe('Test memory');
    });

    it('returns null for non-existent ID', async () => {
      const result = await client.getMemory('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });

  // ==========================================================================
  // Tier Management Tests
  // ==========================================================================

  describe('updateTier()', () => {
    it('updates memory tier', async () => {
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Memory to promote',
        tier: 'short_term',
      });

      const updated = await client.updateTier(memory.id, 'semantic');

      expect(updated.tier).toBe('semantic');
      expect(updated.updatedAt.getTime()).toBeGreaterThan(memory.createdAt.getTime());
    });

    it('can demote tier', async () => {
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Semantic memory',
        tier: 'semantic',
      });

      const updated = await client.updateTier(memory.id, 'episodic');
      expect(updated.tier).toBe('episodic');
    });
  });

  // ==========================================================================
  // Memory Deletion Tests
  // ==========================================================================

  describe('deleteMemory()', () => {
    it('deletes memory by ID', async () => {
      const memory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Memory to delete',
      });

      await client.deleteMemory(memory.id);

      const retrieved = await client.getMemory(memory.id);
      expect(retrieved).toBeNull();
    });

    it('handles deletion of non-existent memory gracefully', async () => {
      // Should not throw
      await expect(
        client.deleteMemory('00000000-0000-0000-0000-000000000000')
      ).resolves.not.toThrow();
    });
  });

  // ==========================================================================
  // Session Management Tests
  // ==========================================================================

  describe('startSession()', () => {
    it('creates a new session', async () => {
      const session = await client.startSession(
        testData.agents.agent1,
        'telegram',
        'user-123'
      );

      expect(session.id).toBeDefined();
      expect(session.agentId).toBe(testData.agents.agent1);
      expect(session.channel).toBe('telegram');
      expect(session.userId).toBe('user-123');
      expect(session.startedAt).toBeInstanceOf(Date);
      expect(session.endedAt).toBeNull();
    });

    it('creates session without userId', async () => {
      const session = await client.startSession(testData.agents.agent1, 'discord');

      expect(session.userId).toBeNull();
    });

    it('creates multiple sessions for same agent', async () => {
      const session1 = await client.startSession(testData.agents.agent1, 'telegram');
      const session2 = await client.startSession(testData.agents.agent1, 'discord');

      expect(session1.id).not.toBe(session2.id);
    });
  });

  describe('endSession()', () => {
    it('ends session and sets endedAt', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      await client.endSession(session.id);

      const ended = await client.getSession(session.id);
      expect(ended!.endedAt).not.toBeNull();
      expect(ended!.endedAt!.getTime()).toBeGreaterThan(session.startedAt.getTime());
    });

    it('promotes short_term memories to episodic on session end', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      // Create memories during session
      const memory1 = await client.store({
        agentId: testData.agents.agent1,
        content: 'Session memory 1',
        tier: 'short_term',
      });
      const memory2 = await client.store({
        agentId: testData.agents.agent1,
        content: 'Session memory 2',
        tier: 'short_term',
      });

      await client.endSession(session.id);

      // Check memories were promoted
      const updated1 = await client.getMemory(memory1.id);
      const updated2 = await client.getMemory(memory2.id);

      expect(updated1!.tier).toBe('episodic');
      expect(updated2!.tier).toBe('episodic');
    });

    it('does not promote memories from other agents', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      // Create memory for different agent
      const otherMemory = await client.store({
        agentId: testData.agents.agent2,
        content: 'Other agent memory',
        tier: 'short_term',
      });

      await client.endSession(session.id);

      const updated = await client.getMemory(otherMemory.id);
      expect(updated!.tier).toBe('short_term'); // Not promoted
    });

    it('does not promote semantic tier memories', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      const semanticMemory = await client.store({
        agentId: testData.agents.agent1,
        content: 'Already semantic',
        tier: 'semantic',
      });

      await client.endSession(session.id);

      const updated = await client.getMemory(semanticMemory.id);
      expect(updated!.tier).toBe('semantic'); // Unchanged
    });

    it('throws error for non-existent session', async () => {
      await expect(
        client.endSession('00000000-0000-0000-0000-000000000000')
      ).rejects.toThrow('Session not found');
    });
  });

  describe('getSession()', () => {
    it('retrieves session by ID', async () => {
      const created = await client.startSession(testData.agents.agent1, 'telegram');

      const retrieved = await client.getSession(created.id);

      expect(retrieved).not.toBeNull();
      expect(retrieved!.id).toBe(created.id);
    });

    it('returns null for non-existent session', async () => {
      const result = await client.getSession('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });

  // ==========================================================================
  // Checkpoint Tests
  // ==========================================================================

  describe('saveCheckpoint()', () => {
    it('saves checkpoint for session', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      const state = {
        messages: [{ role: 'user', content: 'Hello' }],
        context: { key: 'value' },
      };

      const checkpoint = await client.saveCheckpoint(session.id, state);

      expect(checkpoint.id).toBeDefined();
      expect(checkpoint.sessionId).toBe(session.id);
      expect(checkpoint.stateJson).toEqual(state);
      expect(checkpoint.createdAt).toBeInstanceOf(Date);
    });

    it('saves multiple checkpoints for same session', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      const cp1 = await client.saveCheckpoint(session.id, { step: 1 });
      const cp2 = await client.saveCheckpoint(session.id, { step: 2 });
      const cp3 = await client.saveCheckpoint(session.id, { step: 3 });

      expect(cp1.id).not.toBe(cp2.id);
      expect(cp2.id).not.toBe(cp3.id);
    });

    it('handles complex nested state', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      const complexState = {
        messages: [
          { role: 'user', content: 'Hello' },
          { role: 'assistant', content: 'Hi!', toolCalls: [{ id: '1', name: 'search' }] },
        ],
        memories: [{ id: '1', content: 'test' }],
        metadata: {
          nested: {
            deeply: {
              value: [1, 2, 3],
            },
          },
        },
      };

      const checkpoint = await client.saveCheckpoint(session.id, complexState);
      expect(checkpoint.stateJson).toEqual(complexState);
    });
  });

  describe('loadCheckpoint()', () => {
    it('loads latest checkpoint for session', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      await client.saveCheckpoint(session.id, { step: 1 });
      await client.saveCheckpoint(session.id, { step: 2 });
      await client.saveCheckpoint(session.id, { step: 3 });

      const latest = await client.loadCheckpoint(session.id);

      expect(latest).not.toBeNull();
      expect(latest!.stateJson).toEqual({ step: 3 });
    });

    it('returns null for session without checkpoints', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      const result = await client.loadCheckpoint(session.id);
      expect(result).toBeNull();
    });

    it('returns null for non-existent session', async () => {
      const result = await client.loadCheckpoint('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });

  describe('pruneCheckpoints()', () => {
    it('keeps only N most recent checkpoints', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      // Create 5 checkpoints
      for (let i = 1; i <= 5; i++) {
        await client.saveCheckpoint(session.id, { step: i });
        // Small delay to ensure different timestamps
        await new Promise(r => setTimeout(r, 10));
      }

      // Keep only 2
      const deleted = await client.pruneCheckpoints(session.id, 2);

      expect(deleted).toBe(3);

      // Verify latest is still accessible
      const latest = await client.loadCheckpoint(session.id);
      expect(latest!.stateJson).toEqual({ step: 5 });
    });

    it('returns 0 when nothing to prune', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      await client.saveCheckpoint(session.id, { step: 1 });

      const deleted = await client.pruneCheckpoints(session.id, 5);
      expect(deleted).toBe(0);
    });

    it('handles empty session', async () => {
      const session = await client.startSession(testData.agents.agent1, 'telegram');

      const deleted = await client.pruneCheckpoints(session.id, 5);
      expect(deleted).toBe(0);
    });
  });
});
