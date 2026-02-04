import { drizzle as drizzlePostgres } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import pg from 'pg';
import type { PoolConfig } from 'pg';
import Database from 'better-sqlite3';
import type { Database as BetterSqlite3Database } from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import os from 'os';
import * as postgresSchema from './schema.js';
// SQLite schema is used via raw SQL in initializeSqliteTables

const { Pool } = pg;

// SSL config type from pg
type SSLConfig = PoolConfig['ssl'];

// Re-export the sqlite database type
export type { BetterSqlite3Database };

// ============================================================================
// Types
// ============================================================================

/**
 * SSL mode for database connections
 * - disable: No SSL (insecure, for local development only)
 * - require: SSL required but no certificate validation
 * - verify-full: SSL with full certificate validation (recommended for production)
 */
export type SSLMode = 'disable' | 'require' | 'verify-full';

export type DatabaseType = 'postgres' | 'sqlite';

export interface DatabaseConfig {
  connectionString?: string;
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  password?: string;
  ssl?: SSLMode | boolean;
  sslCa?: string; // Path to CA certificate file
}

export interface SqliteConfig {
  path?: string; // Defaults to ~/.cnidarian/data.db
}

export interface PostgresClientResult {
  type: 'postgres';
  db: ReturnType<typeof drizzlePostgres>;
  pool: pg.Pool;
  close: () => Promise<void>;
}

export interface SqliteClientResult {
  type: 'sqlite';
  db: ReturnType<typeof drizzleSqlite>;
  sqlite: BetterSqlite3Database;
  close: () => Promise<void>;
}

export type DatabaseClientResult = PostgresClientResult | SqliteClientResult;

// ============================================================================
// SSL Configuration
// ============================================================================

/**
 * Build SSL configuration based on mode and environment
 */
function buildSSLConfig(
  mode: SSLMode | boolean | undefined,
  caPath?: string
): SSLConfig {
  // Handle boolean for backwards compatibility
  if (mode === false || mode === 'disable') {
    return false;
  }

  if (mode === true || mode === 'require') {
    // SSL required but no certificate validation
    // WARNING: This is vulnerable to MITM attacks, use only when necessary
    return { rejectUnauthorized: false };
  }

  if (mode === 'verify-full') {
    // Full SSL with certificate validation (recommended)
    const sslConfig: { rejectUnauthorized: boolean; ca?: string } = {
      rejectUnauthorized: true,
    };

    // Load CA certificate if provided
    if (caPath) {
      try {
        sslConfig.ca = fs.readFileSync(caPath, 'utf-8');
      } catch (error) {
        throw new Error(
          `Failed to read SSL CA certificate from ${caPath}: ` +
          `${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    return sslConfig;
  }

  // Default: no SSL for development
  return false;
}

/**
 * Determine SSL mode from environment
 */
function getSSLModeFromEnv(): SSLMode {
  const mode = process.env.DB_SSL_MODE?.toLowerCase();

  if (mode === 'disable' || mode === 'require' || mode === 'verify-full') {
    return mode;
  }

  // Default based on NODE_ENV
  const isProduction = process.env.NODE_ENV === 'production';
  return isProduction ? 'require' : 'disable';
}

// ============================================================================
// PostgreSQL Connection
// ============================================================================

/**
 * Create a PostgreSQL database connection
 *
 * IMPORTANT: No default credentials - must be explicitly provided
 * via config or environment variables for security.
 *
 * SSL Configuration:
 * - Set DB_SSL_MODE=require for basic SSL (default in production)
 * - Set DB_SSL_MODE=verify-full + DB_SSL_CA for full validation
 * - Set DB_SSL_MODE=disable for local development (insecure)
 */
export function createDb(config: DatabaseConfig) {
  // Require explicit configuration - no defaults for credentials
  if (!config.connectionString && !config.password) {
    console.warn(
      '[Cnidarian] Warning: No database password provided. ' +
      'Set DATABASE_URL or DB_PASSWORD environment variable.'
    );
  }

  // Determine SSL configuration
  const sslMode = typeof config.ssl === 'string' ? config.ssl :
                  config.ssl === true ? 'require' :
                  config.ssl === false ? 'disable' :
                  getSSLModeFromEnv();

  const ssl = buildSSLConfig(sslMode, config.sslCa);

  // Log SSL status in development
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[Cnidarian] Database SSL mode: ${sslMode}`);
  }

  const pool = new Pool({
    connectionString: config.connectionString,
    host: config.host ?? 'localhost',
    port: config.port ?? 5432,
    database: config.database,
    user: config.user,
    password: config.password,
    ssl,
  });

  const db = drizzlePostgres(pool, { schema: postgresSchema });

  return { db, pool };
}

/**
 * Create PostgreSQL database from environment variables
 *
 * Environment Variables:
 * - DATABASE_URL: Full connection string (takes precedence)
 * - DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD: Individual settings
 * - DB_SSL_MODE: SSL mode (disable, require, verify-full)
 * - DB_SSL_CA: Path to CA certificate for verify-full mode
 */
export function createDbFromEnv() {
  const connectionString = process.env.DATABASE_URL;
  const sslMode = getSSLModeFromEnv();
  const sslCa = process.env.DB_SSL_CA;

  if (connectionString) {
    return createDb({
      connectionString,
      ssl: sslMode,
      sslCa,
    });
  }

  return createDb({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : undefined,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: sslMode,
    sslCa,
  });
}

// ============================================================================
// SQLite Connection
// ============================================================================

/**
 * Get the default SQLite database path
 */
export function getDefaultSqlitePath(): string {
  const cnidarianDir = path.join(os.homedir(), '.cnidarian');
  return path.join(cnidarianDir, 'data.db');
}

/**
 * Ensure the Cnidarian data directory exists
 */
function ensureDataDirectory(dbPath: string): void {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`[Cnidarian] Created data directory: ${dir}`);
  }
}

export interface SqliteDbResult {
  db: ReturnType<typeof drizzleSqlite>;
  sqlite: BetterSqlite3Database;
}

/**
 * Create a SQLite database connection
 *
 * LIMITATIONS:
 * - No vector/semantic search (uses keyword search fallback)
 * - Single-user only (SQLite file locking)
 * - Not recommended for production with multiple users
 *
 * @param config SQLite configuration
 * @returns SQLite database instance
 */
export function createSqliteDb(config: SqliteConfig = {}): SqliteDbResult {
  const dbPath = config.path ?? getDefaultSqlitePath();

  // Ensure directory exists
  ensureDataDirectory(dbPath);

  console.log(`[Cnidarian] Using SQLite database at: ${dbPath}`);
  console.log('[Cnidarian] WARNING: SQLite has limitations:');
  console.log('  - No vector/semantic search (keyword fallback only)');
  console.log('  - Single-user only');
  console.log('  - Set DATABASE_URL for PostgreSQL in production');

  const sqlite = new Database(dbPath);

  // Enable WAL mode for better concurrent read performance
  sqlite.pragma('journal_mode = WAL');

  const db = drizzleSqlite(sqlite);

  return { db, sqlite };
}

/**
 * Initialize SQLite tables
 */
export function initializeSqliteTables(sqlite: BetterSqlite3Database): void {
  // Create tables if they don't exist
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS memories (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      content TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'short_term',
      embedding TEXT,
      metadata TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      channel TEXT NOT NULL,
      user_id TEXT,
      metadata TEXT,
      started_at INTEGER NOT NULL DEFAULT (unixepoch()),
      ended_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS checkpoints (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      state_json TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      persona TEXT,
      model TEXT DEFAULT 'qwen2.5:72b',
      system_prompt TEXT,
      tools TEXT,
      status TEXT NOT NULL DEFAULT 'idle',
      owner_id TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
      deleted_at INTEGER
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS memories_agent_id_idx ON memories(agent_id);
    CREATE INDEX IF NOT EXISTS memories_tier_idx ON memories(tier);
    CREATE INDEX IF NOT EXISTS sessions_agent_id_idx ON sessions(agent_id);
    CREATE INDEX IF NOT EXISTS checkpoints_session_id_idx ON checkpoints(session_id);
    CREATE INDEX IF NOT EXISTS agents_name_idx ON agents(name);
  `);

  console.log('[Cnidarian] SQLite tables initialized');
}

// ============================================================================
// Auto-Detection Factory
// ============================================================================

/**
 * Create a database client with automatic backend detection
 *
 * Auto-detection logic:
 * 1. If DATABASE_URL is set → PostgreSQL
 * 2. If individual DB_* vars are set → PostgreSQL
 * 3. Otherwise → SQLite fallback at ~/.cnidarian/data.db
 *
 * @returns Unified database client with type indicator
 */
export function createDatabaseClient(): DatabaseClientResult {
  const hasPostgresConfig =
    process.env.DATABASE_URL ||
    process.env.DB_HOST ||
    process.env.DB_PASSWORD;

  if (hasPostgresConfig) {
    console.log('[Cnidarian] Using PostgreSQL database');
    const { db, pool } = createDbFromEnv();

    return {
      type: 'postgres',
      db,
      pool,
      close: async () => {
        await pool.end();
      },
    };
  }

  // SQLite fallback
  console.log('[Cnidarian] No DATABASE_URL found, using SQLite fallback');
  const { db, sqlite } = createSqliteDb();

  // Initialize tables
  initializeSqliteTables(sqlite);

  return {
    type: 'sqlite',
    db,
    sqlite,
    close: async () => {
      sqlite.close();
    },
  };
}

// ============================================================================
// Type Exports
// ============================================================================

export type PostgresDatabase = ReturnType<typeof createDb>['db'];
export type SqliteDatabase = ReturnType<typeof createSqliteDb>['db'];

// For backward compatibility, Database defaults to PostgreSQL
// Use AnyDatabase for union type
export type Database = PostgresDatabase;
export type AnyDatabase = PostgresDatabase | SqliteDatabase;
