/**
 * SQLite Schema for Cnidarian Memory
 *
 * This schema is used when PostgreSQL is not available.
 *
 * LIMITATIONS:
 * - No vector search (uses keyword search fallback)
 * - Single-user only (SQLite file locking)
 * - Not recommended for production
 */

import {
  sqliteTable,
  text,
  integer,
} from 'drizzle-orm/sqlite-core';

// ============================================================================
// Memories Table
// ============================================================================

export const memoriesSqlite = sqliteTable('memories', {
  id: text('id').primaryKey(),
  agentId: text('agent_id').notNull(),
  content: text('content').notNull(),
  tier: text('tier', { enum: ['short_term', 'episodic', 'semantic'] })
    .notNull()
    .default('short_term'),
  // Note: No vector support in SQLite - embeddings stored as JSON string
  embedding: text('embedding'), // JSON stringified number[]
  metadata: text('metadata'), // JSON stringified object
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type MemorySqlite = typeof memoriesSqlite.$inferSelect;
export type NewMemorySqlite = typeof memoriesSqlite.$inferInsert;

// ============================================================================
// Sessions Table
// ============================================================================

export const sessionsSqlite = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  agentId: text('agent_id').notNull(),
  channel: text('channel', { enum: ['telegram', 'discord', 'whatsapp', 'api', 'webhook'] })
    .notNull(),
  userId: text('user_id'),
  metadata: text('metadata'), // JSON stringified object
  startedAt: integer('started_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  endedAt: integer('ended_at', { mode: 'timestamp' }),
});

export type SessionSqlite = typeof sessionsSqlite.$inferSelect;
export type NewSessionSqlite = typeof sessionsSqlite.$inferInsert;

// ============================================================================
// Checkpoints Table
// ============================================================================

export const checkpointsSqlite = sqliteTable('checkpoints', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  stateJson: text('state_json').notNull(), // JSON stringified object
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type CheckpointSqlite = typeof checkpointsSqlite.$inferSelect;
export type NewCheckpointSqlite = typeof checkpointsSqlite.$inferInsert;

// ============================================================================
// Agents Table
// ============================================================================

export const agentsSqlite = sqliteTable('agents', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  persona: text('persona'),
  model: text('model').default('qwen2.5:72b'),
  systemPrompt: text('system_prompt'),
  tools: text('tools'), // JSON stringified string[]
  status: text('status', { enum: ['active', 'idle', 'error', 'disabled'] })
    .notNull()
    .default('idle'),
  ownerId: text('owner_id'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
});

export type AgentSqlite = typeof agentsSqlite.$inferSelect;
export type NewAgentSqlite = typeof agentsSqlite.$inferInsert;
