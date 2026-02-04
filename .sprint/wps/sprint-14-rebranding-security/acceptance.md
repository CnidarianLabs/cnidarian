# Sprint 14 Acceptance Criteria

## US-14-000: Rebrand Jellyfish → Cnidarian

### Acceptance Tests
```bash
# No jellyfish references in code
grep -ri "jellyfish" --include="*.ts" --include="*.tsx" packages/ apps/
# Expected: 0 results

# No jellyfish references in package.json
grep -ri "jellyfish" --include="package.json" .
# Expected: 0 results

# CLI works with new name
npx @cnidarian/cli --version
# Expected: Shows version

# Config directory is correct
ls ~/.cnidarian/
# Expected: Directory exists after init
```

### Manual Verification
- [ ] All imports compile with @cnidarian/* paths
- [ ] Docker images build with cnidarian names
- [ ] Documentation references Cnidarian throughout

---

## US-14-001: Remove Hardcoded Secrets

### Acceptance Tests
```bash
# No hardcoded secrets
grep -r "dev-secret\|change-me\|jellyfish-dev" packages/
# Expected: 0 results

# Startup fails without secrets
unset ENCRYPTION_KEY JWT_SECRET TOKEN_SECRET
node packages/api/dist/index.js
# Expected: Error message about missing secrets
```

### Manual Verification
- [ ] .env.example documents all required secrets
- [ ] Error messages include setup instructions
- [ ] Tests use dedicated test secrets

---

## US-14-002: Replace XOR with AES-256-GCM

### Acceptance Tests
```typescript
// Test encryption roundtrip
const encrypted = await encrypt('test-data');
const decrypted = await decrypt(encrypted);
expect(decrypted).toBe('test-data');

// Test encryption produces different ciphertext each time (random IV)
const enc1 = await encrypt('same-data');
const enc2 = await encrypt('same-data');
expect(enc1).not.toBe(enc2);
```

### Manual Verification
- [ ] No XOR encryption code remains
- [ ] AESEncryptionService from environments.ts is used
- [ ] IV is generated per encryption

---

## US-14-003: SSL/TLS Database Configuration

### Acceptance Tests
```bash
# SSL mode environment variable works
DB_SSL_MODE=require node packages/memory/dist/index.js
# Expected: Connects with SSL

# Custom CA works
DB_SSL_CA=/path/to/ca.pem DB_SSL_MODE=verify-full node ...
# Expected: Validates certificate
```

### Manual Verification
- [ ] DB_SSL_MODE documented in .env.example
- [ ] Default is 'require' in production
- [ ] rejectUnauthorized: false is removed

---

## US-14-004: Secret Generation CLI

### Acceptance Tests
```bash
# Init command exists
cnidarian init --help
# Expected: Shows help text

# Generates secrets
cnidarian init --dry-run
# Expected: Outputs 4 secrets

# Creates .env file
cnidarian init --yes
cat .env
# Expected: Contains ENCRYPTION_KEY, JWT_SECRET, TOKEN_SECRET
```

### Manual Verification
- [ ] Secrets are cryptographically random (256-bit)
- [ ] Warning shown if .env exists
- [ ] Interactive mode works

---

## US-14-005: Startup Validation

### Acceptance Tests
```bash
# Missing ENCRYPTION_KEY
unset ENCRYPTION_KEY
cnidarian start
# Expected: "ENCRYPTION_KEY not set. Run 'cnidarian init'"

# Weak secret
ENCRYPTION_KEY=short cnidarian start
# Expected: "ENCRYPTION_KEY must be at least 32 characters"

# Skip validation
cnidarian start --skip-validation
# Expected: Starts (for testing only)
```

### Manual Verification
- [ ] All required secrets validated
- [ ] Error messages are helpful
- [ ] Skip flag only for testing
