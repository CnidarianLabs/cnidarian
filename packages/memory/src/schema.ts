import {
  pgTable,
  text,
  timestamp,
  jsonb,
  index,
  uuid,
  vector,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================================================
// Enums
// ============================================================================

export const memoryTierEnum = pgEnum('memory_tier', [
  'short_term',
  'episodic',
  'semantic',
]);

export const channelEnum = pgEnum('channel', [
  'telegram',
  'discord',
  'whatsapp',
  'api',
  'webhook',
]);

export const agentStatusEnum = pgEnum('agent_status', [
  'active',
  'idle',
  'error',
  'disabled',
]);

// ============================================================================
// Memories Table
// ============================================================================

export const memories = pgTable(
  'memories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    agentId: text('agent_id').notNull(),
    content: text('content').notNull(),
    tier: memoryTierEnum('tier').notNull().default('short_term'),
    embedding: vector('embedding', { dimensions: 1536 }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    agentIdIdx: index('memories_agent_id_idx').on(table.agentId),
    tierIdx: index('memories_tier_idx').on(table.tier),
    createdAtIdx: index('memories_created_at_idx').on(table.createdAt),
    // HNSW index for fast approximate nearest neighbor search
    embeddingIdx: index('memories_embedding_idx').using(
      'hnsw',
      table.embedding.op('vector_cosine_ops')
    ),
  })
);

export type Memory = typeof memories.$inferSelect;
export type NewMemory = typeof memories.$inferInsert;

// ============================================================================
// Sessions Table
// ============================================================================

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    agentId: text('agent_id').notNull(),
    channel: channelEnum('channel').notNull(),
    userId: text('user_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    startedAt: timestamp('started_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
  },
  (table) => ({
    agentIdIdx: index('sessions_agent_id_idx').on(table.agentId),
    channelIdx: index('sessions_channel_idx').on(table.channel),
    userIdIdx: index('sessions_user_id_idx').on(table.userId),
    startedAtIdx: index('sessions_started_at_idx').on(table.startedAt),
  })
);

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

// ============================================================================
// Checkpoints Table
// ============================================================================

export const checkpoints = pgTable(
  'checkpoints',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    stateJson: jsonb('state_json').notNull().$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    sessionIdIdx: index('checkpoints_session_id_idx').on(table.sessionId),
    createdAtIdx: index('checkpoints_created_at_idx').on(table.createdAt),
  })
);

export type Checkpoint = typeof checkpoints.$inferSelect;
export type NewCheckpoint = typeof checkpoints.$inferInsert;

// ============================================================================
// Agents Table
// ============================================================================

export const agents = pgTable(
  'agents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    persona: text('persona'),
    model: text('model').default('qwen2.5:72b'),
    systemPrompt: text('system_prompt'),
    tools: jsonb('tools').$type<string[]>().default([]),
    status: agentStatusEnum('status').notNull().default('idle'),
    ownerId: text('owner_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    nameIdx: index('agents_name_idx').on(table.name),
    statusIdx: index('agents_status_idx').on(table.status),
    ownerIdIdx: index('agents_owner_id_idx').on(table.ownerId),
  })
);

export type Agent = typeof agents.$inferSelect;
export type NewAgent = typeof agents.$inferInsert;

// ============================================================================
// SQL Helpers
// ============================================================================

/**
 * Enable pgvector extension (run once on database setup)
 */
export const enablePgvector = sql`CREATE EXTENSION IF NOT EXISTS vector`;

/**
 * Cosine similarity search query helper
 */
export const cosineSimilarity = (
  column: typeof memories.embedding,
  queryVector: number[]
) => sql<number>`1 - (${column} <=> ${JSON.stringify(queryVector)}::vector)`;
