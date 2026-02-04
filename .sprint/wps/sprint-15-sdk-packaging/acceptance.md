# Sprint 15 Acceptance Criteria

## US-15-001: NPM Publishing Preparation

### Acceptance Tests
```bash
# Package metadata is complete
cat packages/core/package.json | jq '.name, .license, .repository'
# Expected: "@cnidarian/core", "MIT", repository object

# Private flag removed from publishable packages
grep -r '"private": true' packages/*/package.json
# Expected: 0 results (or only internal packages)

# Clean pack output
pnpm -r exec npm pack --dry-run
# Expected: No errors, lists package contents

# No secrets in package
tar -tzf cnidarian-core-*.tgz | grep -i secret
# Expected: 0 results
```

### Manual Verification
- [ ] Each package has README.md with API docs
- [ ] Each package has LICENSE (MIT)
- [ ] Each package has CHANGELOG.md
- [ ] repository/bugs/homepage fields present
- [ ] workspace:* resolved to actual versions

---

## US-15-002: Meta SDK Package (@cnidarian/sdk)

### Acceptance Tests
```typescript
// Verify unified exports
import {
  MemoryClient,
  createBaseGraph,
  GatewayBridge,
  createCnidarian
} from '@cnidarian/sdk';

// Verify unified initialization
const cnid = await createCnidarian({
  database: 'sqlite',
  ollama: { host: 'http://localhost:11434' }
});
expect(cnid).toBeDefined();
```

### Manual Verification
- [ ] `packages/sdk/` directory exists
- [ ] Re-exports all public APIs
- [ ] `createCnidarian()` function works
- [ ] TypeScript types included
- [ ] README with examples

---

## US-15-003: Python SDK - HTTP Client

### Acceptance Tests
```bash
# Package installs correctly
cd python && pip install -e .

# Import works
python -c "from cnidarian import Cnidarian; print(Cnidarian)"
# Expected: <class 'cnidarian.client.Cnidarian'>

# Type hints present
python -c "import cnidarian; print(cnidarian.__file__)"
ls python/src/cnidarian/py.typed
# Expected: File exists

# Tests pass
cd python && pytest
# Expected: All tests pass
```

### Manual Verification
- [ ] HTTP client using httpx
- [ ] Async support with aiohttp
- [ ] Sync wrapper for simple use
- [ ] pyproject.toml complete
- [ ] Documentation with examples

---

## US-15-004: CLI Command Structure

### Acceptance Tests
```bash
# Version command
cnidarian --version
# Expected: Shows version number

# Help command
cnidarian --help
# Expected: Lists all commands

# Init command
cnidarian init --help
# Expected: Shows init options

# Start/stop commands
cnidarian start --help
cnidarian stop --help
# Expected: Shows options

# Doctor command
cnidarian doctor
# Expected: Shows system health

# Agent commands
cnidarian agent list
cnidarian agent create --help
cnidarian agent delete --help
# Expected: Commands work

# Memory commands
cnidarian memory search --help
cnidarian memory store --help
# Expected: Commands work

# Config commands
cnidarian config get --help
cnidarian config set --help
# Expected: Commands work

# Export command
cnidarian export --help
# Expected: Shows export options
```

### Manual Verification
- [ ] commander.js for command parsing
- [ ] All commands documented
- [ ] Shell completion support
- [ ] Consistent error messages

---

## US-15-005: Database Auto-Detection

### Acceptance Tests
```bash
# SQLite fallback when no DATABASE_URL
unset DATABASE_URL
cnidarian start
ls ~/.cnidarian/data.db
# Expected: File exists

# PostgreSQL when DATABASE_URL set
export DATABASE_URL=postgres://user:pass@localhost:5432/cnidarian
cnidarian start
# Expected: Connects to PostgreSQL

# Export works with SQLite
unset DATABASE_URL
cnidarian export --output backup.sql
# Expected: Creates backup file

# Import works
cnidarian import backup.sql
# Expected: Restores data
```

### Manual Verification
- [ ] SQLite via better-sqlite3
- [ ] Drizzle adapter for SQLite
- [ ] Data stored in ~/.cnidarian/data.db
- [ ] Export/import commands work
- [ ] Clear documentation on PostgreSQL vs SQLite
