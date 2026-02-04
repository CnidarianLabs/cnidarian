# Sprint 15: SDK Packaging & CLI

**Duration**: Week 15
**Goal**: Package SDK for npm/pip, finalize CLI, add database portability

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 23 |
| Completed | 0 |
| Remaining | 23 |
| Status | **PLANNED** |

---

## Stories

### NPM Publishing (Epic 15)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-15-001 | NPM Publishing Preparation | 5 | TBD | PLANNED |
| US-15-002 | Meta SDK Package (@cnidarian/sdk) | 3 | TBD | PLANNED |
| **Subtotal** | | **8** | | |

### Python SDK (Epic 15)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-15-003 | Python SDK - HTTP Client | 5 | TBD | PLANNED |
| **Subtotal** | | **5** | | |

### CLI Finalization (Epic 15)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-15-004 | CLI Command Structure | 5 | TBD | PLANNED |
| US-15-005 | Database Auto-Detection | 5 | TBD | PLANNED |
| **Subtotal** | | **10** | | |

---

## Definition of Done

### US-15-001: NPM Publishing Preparation
- [ ] Remove `"private": true` from publishable packages
- [ ] Add README.md to each package with API docs
- [ ] Add LICENSE (MIT) to each package
- [ ] Add CHANGELOG.md to each package
- [ ] Add repository/bugs/homepage fields to package.json
- [ ] Resolve `workspace:*` to actual versions at publish time
- [ ] Create prepublish script to build and test
- [ ] `npm pack` produces clean tarballs
- [ ] Verify no secrets in package contents

### US-15-002: Meta SDK Package (@cnidarian/sdk)
- [ ] Create `packages/sdk/` directory
- [ ] Re-export all public APIs from child packages
- [ ] Provide unified `createCnidarian()` initialization function
- [ ] Include TypeScript types
- [ ] Document in README with examples
- [ ] Tests for unified API

### US-15-003: Python SDK - HTTP Client
- [ ] Create `python/cnidarian/` package structure
- [ ] Implement HTTP client using httpx
- [ ] Support async/await with aiohttp
- [ ] Provide synchronous wrapper for simple use cases
- [ ] Add type hints (py.typed)
- [ ] Include pyproject.toml for PyPI publishing
- [ ] Write Python tests with pytest
- [ ] Document API with examples

### US-15-004: CLI Command Structure
- [ ] Add commander.js for command parsing
- [ ] Implement `cnidarian init` - Setup wizard
- [ ] Implement `cnidarian start` - Start all services
- [ ] Implement `cnidarian stop` - Stop services
- [ ] Implement `cnidarian chat` - REPL mode (existing)
- [ ] Implement `cnidarian doctor` - Health check
- [ ] Implement `cnidarian agent [create|list|delete]`
- [ ] Implement `cnidarian memory [search|store]`
- [ ] Implement `cnidarian config [get|set]`
- [ ] Implement `cnidarian export` - Database export
- [ ] Add `--help` and `--version` flags
- [ ] Add shell completion support

### US-15-005: Database Auto-Detection
- [ ] Add SQLite fallback via better-sqlite3
- [ ] Implement Drizzle adapter for SQLite
- [ ] Use SQLite as default when DATABASE_URL not set
- [ ] Store SQLite file in `~/.cnidarian/data.db`
- [ ] Add `cnidarian export` to dump database
- [ ] Add `cnidarian import` to restore database
- [ ] Document PostgreSQL vs SQLite differences
- [ ] Document migration path from SQLite to PostgreSQL

---

## Technical Details

### Package Metadata Template

```json
{
  "name": "@cnidarian/core",
  "version": "1.0.0",
  "private": false,
  "license": "MIT",
  "description": "Core types and utilities for Cnidarian AI agents",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/saulbuilds/cnidarian.git",
    "directory": "packages/core"
  },
  "homepage": "https://docs.cnidarian.org",
  "bugs": {
    "url": "https://github.com/saulbuilds/cnidarian/issues"
  },
  "keywords": ["cnidarian", "ai", "agent", "langraph", "memory"],
  "publishConfig": {
    "access": "public"
  },
  "author": "Saul Loveman",
  "engines": {
    "node": ">=20"
  }
}
```

### Meta SDK Structure

```typescript
// packages/sdk/src/index.ts
export { MemoryClient } from '@cnidarian/memory';
export { createBaseGraph, ToolRegistry } from '@cnidarian/orchestrator';
export { GatewayBridge } from '@cnidarian/gateway';
export { BrowserSessionManager } from '@cnidarian/browser';
export { WorkspaceManager } from '@cnidarian/ide';
export { createApp, startServer } from '@cnidarian/api';

export interface CnidarianConfig {
  database?: string;
  ollama?: { host: string; model?: string };
  openai?: { apiKey: string; model?: string };
}

export async function createCnidarian(config: CnidarianConfig) {
  // Unified initialization
}
```

### Python SDK Structure

```
python/
├── pyproject.toml
├── README.md
├── LICENSE
└── src/
    └── cnidarian/
        ├── __init__.py
        ├── client.py      # Main Cnidarian client
        ├── agents.py      # Agent operations
        ├── memory.py      # Memory operations
        ├── types.py       # Pydantic models
        └── py.typed       # Type hints marker
```

### pyproject.toml

```toml
[project]
name = "cnidarian"
version = "1.0.0"
description = "Python client for Cnidarian AI agents"
authors = [{name = "Saul Loveman"}]
license = {text = "MIT"}
readme = "README.md"
requires-python = ">=3.9"
dependencies = [
    "httpx>=0.25",
    "pydantic>=2.0",
]

[project.optional-dependencies]
async = ["aiohttp>=3.9"]
dev = ["pytest>=7.0", "pytest-asyncio>=0.21"]

[project.urls]
Homepage = "https://cnidarian.org"
Documentation = "https://docs.cnidarian.org"
Repository = "https://github.com/saulbuilds/cnidarian"

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```

### CLI Command Tree

```
cnidarian
├── init          Generate secrets, create .env
├── start         Start local services (Docker or embedded)
├── stop          Stop local services
├── doctor        Check system health
├── chat          Interactive REPL
├── agent
│   ├── create    Create new agent
│   ├── list      List all agents
│   ├── delete    Delete agent
│   └── chat      Chat with specific agent
├── memory
│   ├── search    Semantic search
│   └── store     Store memory
├── config
│   ├── get       Get config value
│   └── set       Set config value
├── export        Export database to file
├── import        Import database from file
└── version       Show version info
```

### Database Auto-Detection

```typescript
// packages/memory/src/db.ts
import path from 'path';
import os from 'os';

export function createDatabaseClient() {
  if (process.env.DATABASE_URL) {
    // PostgreSQL with full features (vector search)
    console.log('[Cnidarian] Using PostgreSQL');
    return createPostgresClient(process.env.DATABASE_URL);
  }

  // SQLite fallback for CLI/local use
  const cnidDataDir = path.join(os.homedir(), '.cnidarian');
  const dbPath = path.join(cnidDataDir, 'data.db');

  console.log(`[Cnidarian] Using SQLite at ${dbPath}`);
  return createSQLiteClient(dbPath);
}
```

### SQLite Limitations (Document These)

| Feature | PostgreSQL | SQLite |
|---------|------------|--------|
| Vector search | ✅ pgvector | ❌ Keyword fallback |
| Concurrent access | ✅ Multi-user | ⚠️ Single-user |
| Scalability | ✅ Production | ⚠️ Dev/testing |
| Setup required | Docker/cloud | None |
| Backup | pg_dump | File copy |

---

## Dependencies

- Sprint 14 (rebranding must be complete first)

---

## Verification

```bash
# NPM Publishing
pnpm -r exec npm pack --dry-run
tar -tzf cnidarian-core-1.0.0.tgz
grep -r "secret" package/  # Should be empty

# Python SDK
cd python && pip install -e . && python -c "from cnidarian import Cnidarian"

# CLI Commands
cnidarian --version
cnidarian init --help
cnidarian doctor
cnidarian agent list

# Database Auto-Detection
unset DATABASE_URL
cnidarian start  # Should use SQLite
ls ~/.cnidarian/data.db  # Should exist

export DATABASE_URL=postgres://...
cnidarian start  # Should use PostgreSQL
```

---

## Notes

- Python SDK is HTTP client only - requires API server running
- SQLite is for development/single-user; PostgreSQL for production
- All packages should use semantic versioning
- Create migration guide for workspace:* → version resolution
