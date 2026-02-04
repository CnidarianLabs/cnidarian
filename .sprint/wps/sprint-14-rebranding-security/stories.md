# Sprint 14 Stories

## US-14-000: Rebrand Jellyfish → Cnidarian

**Points**: 8
**Status**: Pending

### Task Breakdown

- [ ] Update all `packages/*/package.json` names to `@cnidarian/*`
- [ ] Rename CLI binary from `jellyfish` to `cnidarian`
- [ ] Update all import statements (`@jellyfish/*` → `@cnidarian/*`)
- [ ] Update Docker image names in docker-compose.yml
- [ ] Update config directory path (`~/.jellyfish/` → `~/.cnidarian/`)
- [ ] Update database defaults (prefix: `cnidarian_`)
- [ ] Update all documentation references
- [ ] Run tests and verify everything passes

### Test Plan (RED)
```bash
# Verify no jellyfish references remain
grep -ri "jellyfish" --include="*.ts" --include="*.json" packages/
# Expected: 0 results

# Verify CLI works with new name
npx @cnidarian/cli --version
# Expected: Shows version
```

---

## US-14-001: Remove Hardcoded Secrets

**Points**: 5
**Status**: Pending

### Task Breakdown

- [ ] Remove `'jellyfish-dev-secret-key-32ch'` from `packages/api/src/stores/keys.ts:6`
- [ ] Remove `'jellyfish-workspace-token-secret'` from `packages/api/src/routes/workspaces.ts:42`
- [ ] Remove default password `'jellyfish'` from `packages/memory/src/db.ts:27`
- [ ] Remove default secrets from `docker-compose.yml`
- [ ] Update `.env.example` with required secrets documentation
- [ ] Add startup validation that fails if secrets missing
- [ ] Update tests to use dedicated test secrets

### Test Plan (RED)
```bash
# Verify no hardcoded secrets
grep -r "dev-secret\|change-me\|jellyfish-dev" packages/
# Expected: 0 results

# Verify startup fails without secrets
unset ENCRYPTION_KEY JWT_SECRET TOKEN_SECRET
node packages/api/dist/index.js
# Expected: Error about missing secrets
```

---

## US-14-002: Replace XOR with AES-256-GCM

**Points**: 5
**Status**: Pending

### Task Breakdown

- [ ] Replace XOR encryption in `packages/api/src/stores/keys.ts:8-28`
- [ ] Use `AESEncryptionService` from `environments.ts`
- [ ] Ensure random IV generated per encryption
- [ ] Store auth tag with ciphertext
- [ ] Write encryption/decryption roundtrip tests
- [ ] Remove all XOR encryption code

### Test Plan (RED)
```typescript
// packages/api/tests/encryption.test.ts
import { encrypt, decrypt } from '../src/stores/keys';

describe('AES-256-GCM Encryption', () => {
  it('roundtrip encrypts and decrypts data', async () => {
    const plaintext = 'sensitive-api-key';
    const encrypted = await encrypt(plaintext);
    const decrypted = await decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it('produces different ciphertext each time (random IV)', async () => {
    const plaintext = 'same-data';
    const enc1 = await encrypt(plaintext);
    const enc2 = await encrypt(plaintext);
    expect(enc1).not.toBe(enc2);
  });
});
```

---

## US-14-003: SSL/TLS Database Configuration

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Add `DB_SSL_MODE` environment variable support
- [ ] Implement modes: `require`, `verify-full`, `disable`
- [ ] Default to `require` in production, `disable` in development
- [ ] Add `DB_SSL_CA` support for custom CA certificates
- [ ] Remove `rejectUnauthorized: false` default
- [ ] Document SSL configuration in README

### Test Plan (RED)
```bash
# Verify SSL mode environment variable works
DB_SSL_MODE=require node packages/memory/dist/index.js
# Expected: Connects with SSL

# Verify custom CA works
DB_SSL_CA=/path/to/ca.pem DB_SSL_MODE=verify-full node ...
# Expected: Validates certificate
```

---

## US-14-004: Secret Generation CLI

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Add `cnidarian init` command to CLI
- [ ] Generate 256-bit random key for `ENCRYPTION_KEY`
- [ ] Generate 256-bit random key for `JWT_SECRET`
- [ ] Generate 256-bit random key for `TOKEN_SECRET`
- [ ] Generate secure database password
- [ ] Implement `--dry-run` flag to output without saving
- [ ] Implement `--yes` flag to auto-confirm
- [ ] Warn if `.env` file already exists

### Test Plan (RED)
```bash
# Verify init command exists
cnidarian init --help
# Expected: Shows help text

# Verify secrets generation (dry run)
cnidarian init --dry-run
# Expected: Outputs 4 secrets to stdout

# Verify .env creation
cnidarian init --yes
cat .env
# Expected: Contains ENCRYPTION_KEY, JWT_SECRET, TOKEN_SECRET
```

---

## US-14-005: Startup Validation

**Points**: 2
**Status**: Pending

### Task Breakdown

- [ ] Create `validateSecrets()` function
- [ ] Check `ENCRYPTION_KEY` exists and is 32+ characters
- [ ] Check `JWT_SECRET` exists and is 32+ characters
- [ ] Check `DATABASE_URL` or allow SQLite fallback
- [ ] Provide helpful error messages with setup instructions
- [ ] Add `--skip-validation` flag for testing only

### Test Plan (RED)
```bash
# Verify missing ENCRYPTION_KEY error
unset ENCRYPTION_KEY
cnidarian start
# Expected: "ENCRYPTION_KEY not set. Run 'cnidarian init'"

# Verify weak secret error
ENCRYPTION_KEY=short cnidarian start
# Expected: "ENCRYPTION_KEY must be at least 32 characters"

# Verify skip validation works
cnidarian start --skip-validation
# Expected: Starts (for testing only)
```
