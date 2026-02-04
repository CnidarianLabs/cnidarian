// Database
export {
  createDb,
  createDbFromEnv,
  createSqliteDb,
  createDatabaseClient,
  getDefaultSqlitePath,
  initializeSqliteTables,
  type Database,
  type PostgresDatabase,
  type SqliteDatabase,
  type AnyDatabase,
  type DatabaseConfig,
  type SqliteConfig,
  type SqliteDbResult,
  type DatabaseClientResult,
  type PostgresClientResult,
  type SqliteClientResult,
  type DatabaseType,
  type SSLMode,
  type BetterSqlite3Database,
} from './db.js';

// Schema (PostgreSQL)
export {
  memories,
  sessions,
  checkpoints,
  agents,
  memoryTierEnum,
  channelEnum,
  agentStatusEnum,
  enablePgvector,
  cosineSimilarity,
  type Memory,
  type NewMemory,
  type Session,
  type NewSession,
  type Checkpoint,
  type NewCheckpoint,
  type Agent,
  type NewAgent,
} from './schema.js';

// Schema (SQLite)
export {
  memoriesSqlite,
  sessionsSqlite,
  checkpointsSqlite,
  agentsSqlite,
  type MemorySqlite,
  type NewMemorySqlite,
  type SessionSqlite,
  type NewSessionSqlite,
  type CheckpointSqlite,
  type NewCheckpointSqlite,
  type AgentSqlite,
  type NewAgentSqlite,
} from './schema-sqlite.js';

// Client
export {
  MemoryClient,
  type MemoryClientConfig,
  type EmbeddingProvider,
  type StoreOptions,
  type SearchOptions,
  type HybridSearchOptions,
  type SearchResult,
} from './client.js';

// Embedding providers
export { OllamaEmbedder, type OllamaEmbedderConfig } from './embedders/ollama.js';
export { MockEmbedder } from './embedders/mock.js';
