# Sprint 14: Rebranding & Security Hardening

**Duration**: Week 14
**Goal**: Rebrand Jellyfish → Cnidarian and harden security

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 26 |
| Completed | 26 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### Rebranding (Epic 14)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-14-000 | Rebrand Jellyfish → Cnidarian | 8 | TBD | **DONE** |
| **Subtotal** | | **8** | | |

### Security Hardening (Epic 14)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-14-001 | Remove Hardcoded Secrets | 5 | TBD | **DONE** |
| US-14-002 | Replace XOR with AES-256-GCM | 5 | TBD | **DONE** |
| US-14-003 | SSL/TLS Database Configuration | 3 | TBD | **DONE** |
| US-14-004 | Secret Generation CLI | 3 | TBD | **DONE** |
| US-14-005 | Startup Validation | 2 | TBD | **DONE** |
| **Subtotal** | | **18** | | |

---

## Definition of Done

### US-14-000: Rebrand Jellyfish → Cnidarian
- [ ] All package.json names updated to @cnidarian/*
- [ ] CLI binary renamed from `jellyfish` to `cnidarian`
- [ ] All import statements updated (@jellyfish/* → @cnidarian/*)
- [ ] Docker image names updated
- [ ] Documentation updated
- [ ] Config directory changed to ~/.cnidarian/
- [ ] Database defaults updated (cnidarian prefix)
- [ ] No remaining "jellyfish" references (grep -ri "jellyfish" returns 0)
- [ ] All tests pass after renaming

### US-14-001: Remove Hardcoded Secrets
- [ ] Remove `'jellyfish-dev-secret-key-32ch'` from keys.ts
- [ ] Remove `'jellyfish-workspace-token-secret'` from workspaces.ts
- [ ] Remove default password `'jellyfish'` from db.ts
- [ ] Remove default secrets from docker-compose.yml
- [ ] Add startup validation that fails if secrets missing
- [ ] Update `.env.example` with required secrets documentation
- [ ] Tests pass with proper test secrets

### US-14-002: Replace XOR with AES-256-GCM
- [ ] Use `AESEncryptionService` from environments.ts
- [ ] Include random IV per encryption
- [ ] Store auth tag with ciphertext
- [ ] Tests for encryption/decryption roundtrip
- [ ] No XOR encryption remains in codebase

### US-14-003: SSL/TLS Database Configuration
- [ ] Add `DB_SSL_MODE` environment variable (require/verify-full/disable)
- [ ] Default to `require` in production, `disable` in development
- [ ] Support custom CA certificate via `DB_SSL_CA`
- [ ] Remove `rejectUnauthorized: false` default
- [ ] Document SSL configuration in README

### US-14-004: Secret Generation CLI
- [ ] Add `cnidarian init` command
- [ ] Generate 256-bit random keys for ENCRYPTION_KEY
- [ ] Generate 256-bit random keys for JWT_SECRET
- [ ] Generate 256-bit random keys for TOKEN_SECRET
- [ ] Generate secure database password
- [ ] Output to stdout or write to `.env` with confirmation
- [ ] Warn if `.env` already exists

### US-14-005: Startup Validation
- [ ] Create `validateSecrets()` function
- [ ] Check ENCRYPTION_KEY (32+ chars)
- [ ] Check JWT_SECRET (32+ chars)
- [ ] Check DATABASE_URL or allow SQLite fallback
- [ ] Provide helpful error messages with setup instructions
- [ ] Add `--skip-validation` flag for testing only

---

## Technical Details

### Files Requiring Rebranding

```
# Package names
packages/core/package.json         → @cnidarian/core
packages/memory/package.json       → @cnidarian/memory
packages/orchestrator/package.json → @cnidarian/orchestrator
packages/gateway/package.json      → @cnidarian/gateway
packages/browser/package.json      → @cnidarian/browser
packages/ide/package.json          → @cnidarian/ide
packages/api/package.json          → @cnidarian/api
packages/auth/package.json         → @cnidarian/auth
packages/cli/package.json          → @cnidarian/cli

# CLI binary
packages/cli/package.json: "bin": { "cnidarian": "./dist/index.js" }

# Import statements
All *.ts files: from '@jellyfish/*' → '@cnidarian/*'

# Docker
docker-compose.yml: image names, container names

# Config paths
~/.jellyfish/ → ~/.cnidarian/
```

### Security Files to Modify

| File | Current Issue |
|------|---------------|
| `packages/api/src/stores/keys.ts:6` | Hardcoded `'jellyfish-dev-secret-key-32ch'` |
| `packages/api/src/routes/workspaces.ts:42` | Hardcoded `'jellyfish-workspace-token-secret'` |
| `packages/memory/src/db.ts:27` | Default password `'jellyfish'` |
| `packages/api/src/stores/keys.ts:8-28` | XOR encryption (replace with AES) |
| `docker-compose.yml:104` | `JWT_SECRET: change-me-in-production` |

### Reference Implementation

Use the existing `AESEncryptionService` from:
`packages/api/src/services/environments.ts`

---

## Domain & Infrastructure

| Domain | Purpose |
|--------|---------|
| cnidarian.org | Main website |
| docs.cnidarian.org | Documentation |
| cnidarian.cloud | Cloud API |
| api.cnidarian.cloud | REST API endpoints |

| NPM Package | Name |
|-------------|------|
| Core | @cnidarian/core |
| Memory | @cnidarian/memory |
| Orchestrator | @cnidarian/orchestrator |
| Gateway | @cnidarian/gateway |
| Browser | @cnidarian/browser |
| IDE | @cnidarian/ide |
| API | @cnidarian/api |
| Auth | @cnidarian/auth |
| CLI | @cnidarian/cli |
| SDK | @cnidarian/sdk |

---

## Verification

```bash
# Verify no jellyfish references remain
grep -ri "jellyfish" --include="*.ts" --include="*.json" --include="*.md" --include="*.yml" packages/ apps/
# Expected: 0 results

# Verify no hardcoded secrets
grep -r "dev-secret" packages/
grep -r "change-me" .
# Expected: 0 results

# Verify startup fails without secrets
unset ENCRYPTION_KEY JWT_SECRET
cnidarian start
# Expected: Clear error message

# Verify CLI works with new name
cnidarian --version
cnidarian init --help
```

---

## Dependencies

- None (foundational sprint)

---

## Blockers

- Domain registration (cnidarian.org, cnidarian.cloud)
- NPM org creation (@cnidarian)

---

## Notes

- This is a breaking change requiring major version bump
- All existing users will need to migrate from @jellyfish/* to @cnidarian/*
- Create migration guide documenting changes
