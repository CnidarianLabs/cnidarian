# @cnidarian/memory

PostgreSQL + pgvector memory service for Cnidarian AI agents with SQLite fallback.

## Installation

```bash
npm install @cnidarian/memory
# or
pnpm add @cnidarian/memory
```

## Quick Start

```typescript
import { createDatabaseClient, MemoryClient } from '@cnidarian/memory';

// Auto-detect database (PostgreSQL if DATABASE_URL set, SQLite fallback)
const { db, type, close } = createDatabaseClient();
console.log(`Using ${type} database`);

// Use with memory client
const memory = new MemoryClient(db, {
  embedder: 'ollama',
  model: 'nomic-embed-text'
});

// Store a memory
await memory.store({
  agentId: 'agent-1',
  content: 'User prefers TypeScript over JavaScript',
  metadata: { category: 'preference' }
});

// Search
const results = await memory.search({
  agentId: 'agent-1',
  query: 'programming language preferences',
  limit: 5
});

// Cleanup
await close();
```

## Database Auto-Detection

The `createDatabaseClient()` function automatically selects the database backend:

| Condition | Backend | Location |
|-----------|---------|----------|
| `DATABASE_URL` set | PostgreSQL | Connection string |
| `DB_HOST` or `DB_PASSWORD` set | PostgreSQL | From env vars |
| Neither set | SQLite | `~/.cnidarian/data.db` |

```typescript
import { createDatabaseClient } from '@cnidarian/memory';

// Auto-detect (recommended)
const client = createDatabaseClient();

// Check which backend was selected
if (client.type === 'postgres') {
  console.log('Using PostgreSQL with vector search');
} else {
  console.log('Using SQLite (limited features)');
}
```

## PostgreSQL Setup

For full features including semantic search, use PostgreSQL with pgvector:

```bash
# Set environment variable
export DATABASE_URL=postgresql://user:pass@localhost:5432/cnidarian

# Or use Docker
docker-compose up -d postgres
```

### SSL Configuration

```bash
DB_SSL_MODE=require         # Basic SSL (default in production)
DB_SSL_MODE=verify-full     # Full certificate validation
DB_SSL_MODE=disable         # No SSL (development only)
DB_SSL_CA=/path/to/ca.pem   # Custom CA for verify-full
```

## SQLite Limitations

When using SQLite fallback:

| Feature | PostgreSQL | SQLite |
|---------|------------|--------|
| Vector/Semantic Search | Yes | No (keyword fallback) |
| Concurrent Users | Many | Single user |
| Production Ready | Yes | Development only |
| Location | Network | `~/.cnidarian/data.db` |

To use PostgreSQL instead:
```bash
export DATABASE_URL=postgresql://user:pass@localhost:5432/cnidarian
```

## Features

- **Semantic Search**: pgvector-powered similarity search (PostgreSQL only)
- **Hybrid Search**: Combined semantic + keyword search
- **Session Management**: Checkpointing and state persistence
- **SSL/TLS Support**: Secure database connections
- **Auto-Detection**: Falls back to SQLite when PostgreSQL unavailable

## API Reference

### createDatabaseClient()

Auto-detect and create appropriate database connection.

```typescript
const { db, type, pool, sqlite, close } = createDatabaseClient();
// type: 'postgres' | 'sqlite'
// pool: pg.Pool (PostgreSQL only)
// sqlite: Database (SQLite only)
// close: () => Promise<void>
```

### createDb(config)

Create PostgreSQL connection explicitly.

```typescript
const { db, pool } = createDb({
  connectionString: 'postgresql://...',
  ssl: 'require'
});
```

### createSqliteDb(config)

Create SQLite connection explicitly.

```typescript
const { db, sqlite } = createSqliteDb({
  path: '/custom/path/data.db'  // Optional, defaults to ~/.cnidarian/data.db
});
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
