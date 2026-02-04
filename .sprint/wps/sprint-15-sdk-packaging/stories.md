# Sprint 15 Stories

## US-15-001: NPM Publishing Preparation

**Points**: 5
**Status**: Pending

### Task Breakdown

- [ ] Remove `"private": true` from publishable packages
- [ ] Add `README.md` to each package with API docs
- [ ] Add `LICENSE` (MIT) to each package
- [ ] Add `CHANGELOG.md` to each package
- [ ] Add `repository`/`bugs`/`homepage` fields to package.json
- [ ] Resolve `workspace:*` to actual versions at publish time
- [ ] Create prepublish script to build and test
- [ ] Verify `npm pack` produces clean tarballs
- [ ] Verify no secrets in package contents

### Test Plan (RED)
```bash
# Verify package metadata
cat packages/core/package.json | jq '.repository, .homepage, .bugs'
# Expected: Valid URLs

# Verify pack works
pnpm -r exec npm pack --dry-run
# Expected: Lists package contents, no errors

# Verify no secrets
tar -xzf *.tgz && grep -r "secret" package/
# Expected: 0 results
```

---

## US-15-002: Meta SDK Package (@cnidarian/sdk)

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Create `packages/sdk/` directory
- [ ] Create `package.json` with @cnidarian/sdk name
- [ ] Re-export all public APIs from child packages
- [ ] Create `createCnidarian()` unified initialization function
- [ ] Include TypeScript types
- [ ] Write README with examples
- [ ] Write tests for unified API

### Test Plan (RED)
```typescript
// packages/sdk/tests/index.test.ts
import {
  MemoryClient,
  createBaseGraph,
  GatewayBridge,
  createCnidarian
} from '../src';

describe('@cnidarian/sdk', () => {
  it('exports MemoryClient', () => {
    expect(MemoryClient).toBeDefined();
  });

  it('exports createBaseGraph', () => {
    expect(createBaseGraph).toBeDefined();
  });

  it('exports GatewayBridge', () => {
    expect(GatewayBridge).toBeDefined();
  });

  it('provides unified initialization', async () => {
    const cnid = await createCnidarian({ database: 'sqlite' });
    expect(cnid).toBeDefined();
  });
});
```

---

## US-15-003: Python SDK - HTTP Client

**Points**: 5
**Status**: Pending

### Task Breakdown

- [ ] Create `python/cnidarian/` package structure
- [ ] Implement HTTP client using httpx
- [ ] Support async/await with aiohttp
- [ ] Provide synchronous wrapper for simple use cases
- [ ] Add type hints (py.typed)
- [ ] Create `pyproject.toml` for PyPI publishing
- [ ] Write Python tests with pytest
- [ ] Document API with examples

### Test Plan (RED)
```python
# python/tests/test_client.py
import pytest
from cnidarian import Cnidarian

class TestCnidarianClient:
    def test_client_initialization(self):
        client = Cnidarian(api_url="http://localhost:3000")
        assert client is not None

    def test_agent_list(self, mock_server):
        client = Cnidarian(api_url=mock_server.url)
        agents = client.agents.list()
        assert isinstance(agents, list)

    @pytest.mark.asyncio
    async def test_async_memory_search(self, mock_server):
        async with Cnidarian(api_url=mock_server.url) as client:
            results = await client.memory.search("test query")
            assert isinstance(results, list)
```

---

## US-15-004: CLI Command Structure

**Points**: 5
**Status**: Pending

### Task Breakdown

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

### Test Plan (RED)
```typescript
// packages/cli/tests/commands.test.ts
import { execSync } from 'child_process';

describe('CLI Commands', () => {
  it('shows version', () => {
    const output = execSync('cnidarian --version').toString();
    expect(output).toMatch(/\d+\.\d+\.\d+/);
  });

  it('shows help', () => {
    const output = execSync('cnidarian --help').toString();
    expect(output).toContain('init');
    expect(output).toContain('start');
    expect(output).toContain('agent');
  });

  it('init command exists', () => {
    const output = execSync('cnidarian init --help').toString();
    expect(output).toContain('Generate secrets');
  });
});
```

---

## US-15-005: Database Auto-Detection

**Points**: 5
**Status**: Pending

### Task Breakdown

- [ ] Add SQLite fallback via better-sqlite3
- [ ] Implement Drizzle adapter for SQLite
- [ ] Use SQLite as default when `DATABASE_URL` not set
- [ ] Store SQLite file in `~/.cnidarian/data.db`
- [ ] Add `cnidarian export` to dump database
- [ ] Add `cnidarian import` to restore database
- [ ] Document PostgreSQL vs SQLite differences
- [ ] Document migration path from SQLite to PostgreSQL

### Test Plan (RED)
```typescript
// packages/memory/tests/auto-detect.test.ts
import { createDatabaseClient } from '../src/db';

describe('Database Auto-Detection', () => {
  it('uses SQLite when DATABASE_URL not set', () => {
    delete process.env.DATABASE_URL;
    const client = createDatabaseClient();
    expect(client.type).toBe('sqlite');
  });

  it('uses PostgreSQL when DATABASE_URL is set', () => {
    process.env.DATABASE_URL = 'postgres://localhost/test';
    const client = createDatabaseClient();
    expect(client.type).toBe('postgres');
  });

  it('stores SQLite in ~/.cnidarian/', () => {
    delete process.env.DATABASE_URL;
    const client = createDatabaseClient();
    expect(client.path).toContain('.cnidarian/data.db');
  });
});
```
