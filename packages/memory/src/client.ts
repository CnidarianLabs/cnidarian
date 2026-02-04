import { eq, desc, and, sql, gt, lt } from 'drizzle-orm';
import type { Database } from './db.js';
import {
  memories,
  sessions,
  checkpoints,
  cosineSimilarity,
  type Memory,
  type Session,
  type Checkpoint,
} from './schema.js';
import type { MemoryTier, Channel } from '@cnidarian/core';

// ============================================================================
// Types
// ============================================================================

export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
}

export interface MemoryClientConfig {
  db: Database;
  embedder: EmbeddingProvider;
}

export interface StoreOptions {
  agentId: string;
  content: string;
  tier?: MemoryTier;
  metadata?: Record<string, unknown>;
}

export interface SearchOptions {
  agentId: string;
  query: string;
  limit?: number;
  threshold?: number;
  tier?: MemoryTier;
}

export interface HybridSearchOptions extends SearchOptions {
  keywords?: string[];
  after?: Date;
  before?: Date;
}

export interface SearchResult extends Memory {
  similarity: number;
}

// ============================================================================
// Memory Client
// ============================================================================

export class MemoryClient {
  private db: Database;
  private embedder: EmbeddingProvider;

  constructor(config: MemoryClientConfig) {
    this.db = config.db;
    this.embedder = config.embedder;
  }

  // --------------------------------------------------------------------------
  // Memory Operations
  // --------------------------------------------------------------------------

  /**
   * Store a memory with automatic embedding generation
   */
  async store(options: StoreOptions): Promise<Memory> {
    if (!options.content || options.content.trim() === '') {
      throw new Error('Content cannot be empty');
    }

    const embedding = await this.embedder.embed(options.content);

    const [memory] = await this.db
      .insert(memories)
      .values({
        agentId: options.agentId,
        content: options.content,
        tier: options.tier ?? 'short_term',
        embedding,
        metadata: options.metadata,
      })
      .returning();

    return memory;
  }

  /**
   * Search memories by semantic similarity
   */
  async search(options: SearchOptions): Promise<SearchResult[]> {
    const queryEmbedding = await this.embedder.embed(options.query);
    const limit = options.limit ?? 10;
    const threshold = options.threshold ?? 0.0;

    const similarityExpr = cosineSimilarity(memories.embedding, queryEmbedding);

    const conditions = [eq(memories.agentId, options.agentId)];

    if (options.tier) {
      conditions.push(eq(memories.tier, options.tier));
    }

    const results = await this.db
      .select({
        id: memories.id,
        agentId: memories.agentId,
        content: memories.content,
        tier: memories.tier,
        embedding: memories.embedding,
        metadata: memories.metadata,
        createdAt: memories.createdAt,
        updatedAt: memories.updatedAt,
        similarity: similarityExpr,
      })
      .from(memories)
      .where(and(...conditions))
      .orderBy(desc(similarityExpr))
      .limit(limit);

    return results
      .filter((r) => r.similarity >= threshold)
      .map((r) => ({
        ...r,
        similarity: r.similarity,
      }));
  }

  /**
   * Hybrid search combining vector similarity with keyword filtering
   */
  async hybridSearch(options: HybridSearchOptions): Promise<SearchResult[]> {
    const queryEmbedding = await this.embedder.embed(options.query);
    const limit = options.limit ?? 10;
    const threshold = options.threshold ?? 0.0;

    const similarityExpr = cosineSimilarity(memories.embedding, queryEmbedding);

    const conditions = [eq(memories.agentId, options.agentId)];

    if (options.tier) {
      conditions.push(eq(memories.tier, options.tier));
    }

    if (options.after) {
      conditions.push(gt(memories.createdAt, options.after));
    }

    if (options.before) {
      conditions.push(lt(memories.createdAt, options.before));
    }

    // Keyword filtering using ILIKE
    if (options.keywords && options.keywords.length > 0) {
      const keywordConditions = options.keywords.map(
        (keyword) => sql`${memories.content} ILIKE ${'%' + keyword + '%'}`
      );
      conditions.push(sql`(${sql.join(keywordConditions, sql` OR `)})`);
    }

    const results = await this.db
      .select({
        id: memories.id,
        agentId: memories.agentId,
        content: memories.content,
        tier: memories.tier,
        embedding: memories.embedding,
        metadata: memories.metadata,
        createdAt: memories.createdAt,
        updatedAt: memories.updatedAt,
        similarity: similarityExpr,
      })
      .from(memories)
      .where(and(...conditions))
      .orderBy(desc(similarityExpr))
      .limit(limit);

    return results
      .filter((r) => r.similarity >= threshold)
      .map((r) => ({
        ...r,
        similarity: r.similarity,
      }));
  }

  /**
   * Get a single memory by ID
   */
  async getMemory(id: string): Promise<Memory | null> {
    const [memory] = await this.db
      .select()
      .from(memories)
      .where(eq(memories.id, id))
      .limit(1);

    return memory ?? null;
  }

  /**
   * Update memory tier
   */
  async updateTier(id: string, tier: MemoryTier): Promise<Memory> {
    const [memory] = await this.db
      .update(memories)
      .set({ tier, updatedAt: new Date() })
      .where(eq(memories.id, id))
      .returning();

    return memory;
  }

  /**
   * Delete a memory
   */
  async deleteMemory(id: string): Promise<void> {
    await this.db.delete(memories).where(eq(memories.id, id));
  }

  // --------------------------------------------------------------------------
  // Session Operations
  // --------------------------------------------------------------------------

  /**
   * Start a new session
   */
  async startSession(
    agentId: string,
    channel: Channel,
    userId?: string
  ): Promise<Session> {
    const [session] = await this.db
      .insert(sessions)
      .values({
        agentId,
        channel,
        userId,
      })
      .returning();

    return session;
  }

  /**
   * End a session and promote short-term memories to episodic
   */
  async endSession(sessionId: string): Promise<void> {
    // Get the session
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionId))
      .limit(1);

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    // End the session
    await this.db
      .update(sessions)
      .set({ endedAt: new Date() })
      .where(eq(sessions.id, sessionId));

    // Promote short-term memories to episodic for this agent
    // (created during this session)
    await this.db
      .update(memories)
      .set({ tier: 'episodic', updatedAt: new Date() })
      .where(
        and(
          eq(memories.agentId, session.agentId),
          eq(memories.tier, 'short_term'),
          gt(memories.createdAt, session.startedAt)
        )
      );
  }

  /**
   * Get session by ID
   */
  async getSession(id: string): Promise<Session | null> {
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.id, id))
      .limit(1);

    return session ?? null;
  }

  // --------------------------------------------------------------------------
  // Checkpoint Operations
  // --------------------------------------------------------------------------

  /**
   * Save a checkpoint for a session
   */
  async saveCheckpoint(
    sessionId: string,
    state: Record<string, unknown>
  ): Promise<Checkpoint> {
    const [checkpoint] = await this.db
      .insert(checkpoints)
      .values({
        sessionId,
        stateJson: state,
      })
      .returning();

    return checkpoint;
  }

  /**
   * Load the latest checkpoint for a session
   */
  async loadCheckpoint(sessionId: string): Promise<Checkpoint | null> {
    const [checkpoint] = await this.db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.sessionId, sessionId))
      .orderBy(desc(checkpoints.createdAt))
      .limit(1);

    return checkpoint ?? null;
  }

  /**
   * Prune old checkpoints, keeping only the N most recent
   */
  async pruneCheckpoints(sessionId: string, keepCount: number): Promise<number> {
    // Get IDs to keep
    const toKeep = await this.db
      .select({ id: checkpoints.id })
      .from(checkpoints)
      .where(eq(checkpoints.sessionId, sessionId))
      .orderBy(desc(checkpoints.createdAt))
      .limit(keepCount);

    const keepIds = toKeep.map((c) => c.id);

    if (keepIds.length === 0) {
      return 0;
    }

    // Delete all others
    const result = await this.db
      .delete(checkpoints)
      .where(
        and(
          eq(checkpoints.sessionId, sessionId),
          sql`${checkpoints.id} NOT IN (${sql.join(
            keepIds.map((id) => sql`${id}`),
            sql`, `
          )})`
        )
      );

    return result.rowCount ?? 0;
  }
}
