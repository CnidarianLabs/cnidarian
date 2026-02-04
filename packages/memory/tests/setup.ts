/**
 * Test Setup for Memory Package
 *
 * Provides utilities for both unit tests (with mocks) and integration tests (with real DB).
 */

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { sql } from 'drizzle-orm';
import * as schema from '../src/schema.js';
import { MemoryClient, type EmbeddingProvider } from '../src/client.js';
import { MockEmbedder } from '../src/embedders/mock.js';

const { Pool } = pg;

// ============================================================================
// Test Database Configuration
// ============================================================================

const TEST_DB_URL = process.env.TEST_DATABASE_URL ??
  'postgresql://cnidarian_test:cnidarian_test@localhost:5433/cnidarian_test';

let testPool: pg.Pool | null = null;
let testDb: ReturnType<typeof drizzle> | null = null;

/**
 * Check if test database is available
 */
export async function isTestDbAvailable(): Promise<boolean> {
  try {
    const pool = new Pool({ connectionString: TEST_DB_URL, connectionTimeoutMillis: 2000 });
    const client = await pool.connect();
    client.release();
    await pool.end();
    return true;
  } catch {
    return false;
  }
}

/**
 * Get or create test database connection
 */
export async function getTestDb() {
  if (!testDb) {
    testPool = new Pool({ connectionString: TEST_DB_URL });
    testDb = drizzle(testPool, { schema });
  }
  return { db: testDb, pool: testPool! };
}

/**
 * Initialize test database schema
 */
export async function initTestDb() {
  const { db } = await getTestDb();

  // Enable pgvector extension
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS vector`);

  // Create enums if they don't exist
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE memory_tier AS ENUM ('short_term', 'episodic', 'semantic');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);

  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE channel AS ENUM ('telegram', 'discord', 'whatsapp', 'api');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);

  // Create tables
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS memories (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      agent_id TEXT NOT NULL,
      content TEXT NOT NULL,
      tier memory_tier NOT NULL DEFAULT 'short_term',
      embedding vector(1536),
      metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      agent_id TEXT NOT NULL,
      channel channel NOT NULL,
      user_id TEXT,
      metadata JSONB,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      ended_at TIMESTAMPTZ
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS checkpoints (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      state_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // Create indexes
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS memories_agent_id_idx ON memories(agent_id)
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS memories_embedding_idx ON memories
    USING hnsw (embedding vector_cosine_ops)
  `);
}

/**
 * Clean all test data
 */
export async function cleanTestDb() {
  const { db } = await getTestDb();
  await db.execute(sql`TRUNCATE TABLE checkpoints CASCADE`);
  await db.execute(sql`TRUNCATE TABLE sessions CASCADE`);
  await db.execute(sql`TRUNCATE TABLE memories CASCADE`);
}

/**
 * Close test database connection
 */
export async function closeTestDb() {
  if (testPool) {
    await testPool.end();
    testPool = null;
    testDb = null;
  }
}

// ============================================================================
// Test Fixtures
// ============================================================================

/**
 * Create a test MemoryClient with mock embedder
 */
export function createTestClient(db: ReturnType<typeof drizzle>): MemoryClient {
  return new MemoryClient({
    db: db as any,
    embedder: new MockEmbedder(1536),
  });
}

/**
 * Create a test MemoryClient with custom embedder
 */
export function createTestClientWithEmbedder(
  db: ReturnType<typeof drizzle>,
  embedder: EmbeddingProvider
): MemoryClient {
  return new MemoryClient({
    db: db as any,
    embedder,
  });
}

/**
 * Sample test data
 */
export const testData = {
  agents: {
    agent1: 'test-agent-1',
    agent2: 'test-agent-2',
  },
  memories: [
    { content: 'Paris is the capital of France', agentId: 'test-agent-1' },
    { content: 'London is the capital of England', agentId: 'test-agent-1' },
    { content: 'Tokyo is the capital of Japan', agentId: 'test-agent-1' },
    { content: 'The user prefers dark mode', agentId: 'test-agent-1' },
    { content: 'Meeting scheduled for Monday at 3pm', agentId: 'test-agent-1' },
    { content: 'Different agent memory', agentId: 'test-agent-2' },
  ],
  sessions: {
    telegram: { agentId: 'test-agent-1', channel: 'telegram' as const, userId: 'user-123' },
    discord: { agentId: 'test-agent-1', channel: 'discord' as const, userId: 'user-456' },
  },
};

// ============================================================================
// Test Helpers
// ============================================================================

/**
 * Wait for a condition with timeout
 */
export async function waitFor(
  condition: () => Promise<boolean>,
  timeoutMs: number = 5000,
  intervalMs: number = 100
): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await condition()) return;
    await new Promise(r => setTimeout(r, intervalMs));
  }
  throw new Error(`Timeout waiting for condition after ${timeoutMs}ms`);
}

/**
 * Generate random string for unique test data
 */
export function randomId(prefix: string = 'test'): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 10)}`;
}
