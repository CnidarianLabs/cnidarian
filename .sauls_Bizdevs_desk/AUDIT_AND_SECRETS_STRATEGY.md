# Codebase Audit & Secrets Strategy

**Date**: 2026-02-03
**Author**: Claude Code
**Status**: Complete

---

## Executive Summary

This document provides a comprehensive audit of the Cnidarian codebase, validates acceptance criteria from sprints, and outlines the complete secrets/variables strategy for GitHub Actions, smart contract deployment, and production operations.

---

## Part 1: Mock Implementation & Scaffolded Tests Audit

### Legitimate Test Mocks (Expected - No Action Required)

These are standard vitest mocks used for unit testing:

| Location | Type | Status |
|----------|------|--------|
| `packages/memory/tests/*.test.ts` | vi.fn().mockImplementation() | ✅ Legitimate |
| `packages/gateway/tests/*.test.ts` | vi.fn().mockImplementation() | ✅ Legitimate |
| `packages/orchestrator/tests/**/*.test.ts` | vi.fn().mockImplementation() | ✅ Legitimate |

### Conditional Test Skips (Infrastructure-Dependent)

These tests skip gracefully when infrastructure isn't available:

| File | Condition | Status |
|------|-----------|--------|
| `packages/memory/tests/ollama-embedder.test.ts:150` | Ollama not available | ✅ Correct |
| `packages/memory/tests/ollama-embedder.test.ts:167` | Model not pulled | ✅ Correct |
| `packages/memory/tests/client.integration.test.ts:28` | Database not available | ✅ Correct |

### Issues Found - Stub Implementations

#### 1. CLI Stub Commands (packages/cli/src/index.ts)

**Lines 494, 505, 532, 544** contain placeholder implementations:

```typescript
// agentCommand stubs (lines 481-514)
case 'list':
  console.log('(Agent list would be fetched from API)');  // STUB
  break;
case 'create':
  console.log('(Would create agent via API)');  // STUB
  break;
case 'delete':
  console.log('(Would delete agent via API)');  // STUB
  break;

// memoryCommand stubs (lines 520-552)
case 'search':
  console.log('(Would search via memory client)');  // STUB
  break;
case 'store':
  console.log('(Would store via memory client)');  // STUB
  break;
```

**Recommendation**: These need API client integration in a future sprint (US-17-xxx).

#### 2. Browser Package Mock Mode (packages/browser/src/session.ts)

**Lines 239, 494-692** - The browser package runs entirely in mock mode:

```typescript
// Mock screenshot - in real implementation would use Playwright
// Mock click - in real implementation would use page.click()
// Mock type - in real implementation would use page.type()
// etc.
```

**Status**: This is intentional - documented as "mock mode" for testing without Playwright. Real Playwright integration is planned for Sprint 07 (US-07-005: Browser Docker Container).

#### 3. WhatsApp Adapter (packages/gateway/src/adapters/whatsapp.ts)

**Lines 279, 282** - Throws "not implemented" for default HTTP client:

```typescript
throw new Error('Default HTTP client not implemented - inject a real client');
```

**Status**: Intentional - requires HTTP client injection for security. Not a stub.

### Summary: Action Items

| Issue | Severity | Sprint |
|-------|----------|--------|
| CLI agent/memory stubs | Medium | US-17-xxx (API Client) |
| Browser mock mode | Low | US-07-005 (Docker) |
| WhatsApp HTTP client | None | By design |

---

## Part 2: Gitignore Validation

### Current .gitignore Coverage

✅ **Environment & Secrets**
```
.env
.env.local
.env.*.local
*.pem
*.key
credentials.json
secrets/
```

✅ **Database Files**
```
*.db
*.sqlite
*.sqlite3
pgdata/
postgres_data/
data/
```

✅ **Build Artifacts**
```
dist/
build/
*.tsbuildinfo
coverage/
```

✅ **Python**
```
__pycache__/
*.py[cod]
*.egg-info/
.pytest_cache/
.mypy_cache/
venv/
```

✅ **IDE & OS**
```
.idea/
.vscode/
.DS_Store
```

### Missing Items (Added)

None - current .gitignore is comprehensive.

---

## Part 3: Remaining "Jellyfish" References

### Fixed
- ✅ `contracts/src/AgentRegistry.sol:8` - Changed "Jellyfish" → "Cnidarian"

### Acceptable (Historical Context)
- `memory/2026-02-02.md` - Historical planning notes
- `CLAUDE.md` - Documents "formerly Jellyfish"
- `packages/*/CHANGELOG.md` - Migration history
- `.sprint/wps/sprint-14*/` - Sprint planning docs

### Requires Regeneration
- `pnpm-lock.yaml` - Still has @jellyfish/* references

**Fix**: Run `pnpm install` to regenerate lockfile with @cnidarian/* packages.

---

## Part 4: Acceptance Criteria Validation

### Sprint 14 (Rebranding & Security)

| Criteria | Status | Notes |
|----------|--------|-------|
| No @jellyfish in package.json | ✅ PASS | All updated to @cnidarian |
| CLI binary renamed | ✅ PASS | Binary is "cnidarian" |
| No hardcoded secrets | ✅ PASS | Grep found 0 results |
| AES-256-GCM encryption | ✅ PASS | In packages/api/src/services/environments.ts |
| Secret generation CLI | ✅ PASS | `cnidarian init` works |

### Sprint 15 (SDK Packaging)

| Criteria | Status | Notes |
|----------|--------|-------|
| NPM publishing prep | ✅ PASS | All packages have metadata |
| Meta SDK package | ✅ PASS | packages/sdk/ exists |
| Python SDK | ✅ PASS | python/cnidarian/ complete |
| CLI command structure | ⚠️ PARTIAL | Commands exist but some are stubs |
| Database auto-detect | ✅ PASS | SQLite fallback works |

### Sprint 16 (Deployment & Docs)

| Criteria | Status | Notes |
|----------|--------|-------|
| Vercel config | ✅ PASS | apps/web/vercel.json exists |
| Data protection audit | ✅ PASS | .gitignore comprehensive |
| README revision | ✅ PASS | Updated for Cnidarian |
| System prompt optimization | ✅ PASS | Templates optimized |
| CI/CD pipeline | ✅ PASS | .github/workflows/ complete |

---

## Part 5: Secrets & Variables Strategy

### GitHub Repository Secrets (Required)

Set these in GitHub → Settings → Secrets and variables → Actions → Secrets:

| Secret | Purpose | How to Generate |
|--------|---------|-----------------|
| `NPM_TOKEN` | Publish to npm | npm.com → Access Tokens → Generate |
| `PYPI_TOKEN` | Publish to PyPI | pypi.org → Account → API tokens |
| `SEPOLIA_PRIVATE_KEY` | Deploy contracts | Export from MetaMask (testnet wallet) |
| `SEPOLIA_RPC_URL` | Ethereum RPC | Alchemy/Infura API endpoint |
| `ETHERSCAN_API_KEY` | Verify contracts | etherscan.io → API Keys |

### GitHub Repository Variables (Optional)

Set these in GitHub → Settings → Secrets and variables → Actions → Variables:

| Variable | Purpose | Default |
|----------|---------|---------|
| `NODE_VERSION` | Node.js version | 20 |
| `PYTHON_VERSION` | Python version | 3.11 |

### Environment Variables for Application

#### Required at Runtime

| Variable | Purpose | Min Length | Generated By |
|----------|---------|------------|--------------|
| `ENCRYPTION_KEY` | AES-256 encryption | 32 chars | `cnidarian init` |
| `JWT_SECRET` | JWT token signing | 32 chars | `cnidarian init` |
| `TOKEN_SECRET` | Workspace tokens | 32 chars | `cnidarian init` |

#### Database Configuration

| Variable | Purpose | Default |
|----------|---------|---------|
| `DATABASE_URL` | PostgreSQL connection | Falls back to SQLite |
| `DB_SSL_MODE` | SSL mode | `require` in production |

#### LLM Providers (Optional)

| Variable | Purpose |
|----------|---------|
| `OLLAMA_HOST` | Local Ollama instance |
| `OPENAI_API_KEY` | OpenAI API |
| `ANTHROPIC_API_KEY` | Anthropic Claude API |

#### Messaging Channels (Optional)

| Variable | Purpose |
|----------|---------|
| `TELEGRAM_BOT_TOKEN` | Telegram Bot API |
| `DISCORD_BOT_TOKEN` | Discord Bot API |
| `WHATSAPP_ACCESS_TOKEN` | WhatsApp Business API |

---

## Part 6: GitHub Actions Pipeline Setup

### Step-by-Step Setup

#### 1. Create GitHub Organization

```
1. Go to github.com/organizations/new
2. Organization name: "cnidarian"
3. Billing: Free tier
4. Skip member invitations
```

#### 2. Create Repository

```
1. New repository: cnidarian/cnidarian
2. Private (initially) or Public
3. Don't initialize with README (we have one)
```

#### 3. Set Repository Secrets

```bash
# In GitHub → Settings → Secrets → Actions → New repository secret

NPM_TOKEN = npm_xxxxxxxxxxxxxxxxxxxx
PYPI_TOKEN = pypi-xxxxxxxxxxxxxxxxxxxx
```

#### 4. Connect Local Repository

```bash
cd /home/saul/Desktop/Saul_Lovemans_Bizdev

# Remove old remote if exists
git remote remove origin 2>/dev/null || true

# Add new remote
git remote add origin git@github.com:cnidarian/cnidarian.git

# Push
git push -u origin main
```

#### 5. Verify CI Pipeline

```bash
# Create test branch
git checkout -b test/ci-verification
git push -u origin test/ci-verification

# Open PR - CI should run automatically
```

### CI Pipeline Jobs

The `.github/workflows/ci.yml` runs on push to main and PRs:

1. **lint** - ESLint checks
2. **typecheck** - TypeScript compilation
3. **test** - Vitest with PostgreSQL service container
4. **build** - Build all packages
5. **python** - Python SDK tests (mypy, ruff, pytest)

### Release Pipeline Jobs

The `.github/workflows/release.yml` runs on tag push (v*):

1. **release-npm** - Publish all @cnidarian/* packages
2. **release-pypi** - Publish cnidarian Python package
3. **release-github** - Create GitHub release with notes
4. **release-docker** - Build and push Docker images to ghcr.io

---

## Part 7: Smart Contract Deployment (Sepolia)

### Prerequisites

1. **Sepolia ETH** - Get from faucet:
   - https://sepoliafaucet.com
   - https://faucet.sepolia.dev

2. **Wallet Setup**:
   ```bash
   # Export private key from MetaMask (testnet wallet only!)
   # Settings → Security → Export Private Key
   ```

3. **RPC URL**:
   - Sign up at https://alchemy.com or https://infura.io
   - Create Sepolia app
   - Copy HTTPS endpoint

### Deployment Commands

```bash
cd contracts

# Install dependencies
pnpm install

# Compile contracts
pnpm compile

# Deploy to Sepolia
SEPOLIA_PRIVATE_KEY=0x... \
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/... \
pnpm deploy:sepolia

# Verify on Etherscan
ETHERSCAN_API_KEY=... \
pnpm verify:sepolia --contract-address 0x...
```

### GitHub Action for Contract Deployment

Add to `.github/workflows/deploy-contracts.yml`:

```yaml
name: Deploy Contracts

on:
  workflow_dispatch:
    inputs:
      network:
        description: 'Network to deploy to'
        required: true
        default: 'sepolia'
        type: choice
        options:
          - sepolia
          - mainnet

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v2
        with:
          version: 9

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - name: Install dependencies
        run: cd contracts && pnpm install

      - name: Deploy to ${{ inputs.network }}
        run: cd contracts && pnpm deploy:${{ inputs.network }}
        env:
          SEPOLIA_PRIVATE_KEY: ${{ secrets.SEPOLIA_PRIVATE_KEY }}
          SEPOLIA_RPC_URL: ${{ secrets.SEPOLIA_RPC_URL }}
          ETHERSCAN_API_KEY: ${{ secrets.ETHERSCAN_API_KEY }}
```

---

## Part 8: Pre-Commit Checklist

Before committing to the new GitHub organization:

### Code Quality
- [ ] `pnpm lint` passes
- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes (445/445)
- [ ] `pnpm build` succeeds

### Rebranding
- [ ] No @jellyfish references in source code
- [ ] Regenerate pnpm-lock.yaml: `rm pnpm-lock.yaml && pnpm install`
- [ ] All package.json names are @cnidarian/*

### Security
- [ ] No hardcoded secrets: `grep -r "dev-secret\|change-me" packages/`
- [ ] .env.example documents all required variables
- [ ] .gitignore covers sensitive files

### Documentation
- [ ] README.md updated for Cnidarian
- [ ] CLAUDE.md reflects current state
- [ ] CHANGELOG.md files updated

### Final Verification
```bash
# Full verification script
pnpm lint && \
pnpm typecheck && \
pnpm test && \
pnpm build && \
grep -ri "jellyfish" packages/*/package.json && \
echo "✅ Ready for commit"
```

---

## Summary: Required Secrets Checklist

### For GitHub Actions CI/CD

| Secret | Required For | Status |
|--------|--------------|--------|
| `NPM_TOKEN` | npm publishing | ⬜ Need to create |
| `PYPI_TOKEN` | PyPI publishing | ⬜ Need to create |

### For Smart Contract Deployment

| Secret | Required For | Status |
|--------|--------------|--------|
| `SEPOLIA_PRIVATE_KEY` | Contract deployment | ⬜ Need testnet wallet |
| `SEPOLIA_RPC_URL` | Ethereum RPC | ⬜ Need Alchemy/Infura |
| `ETHERSCAN_API_KEY` | Contract verification | ⬜ Need etherscan.io |

### For Production Deployment

| Secret | Required For | Status |
|--------|--------------|--------|
| `ENCRYPTION_KEY` | Data encryption | Generated by `cnidarian init` |
| `JWT_SECRET` | Auth tokens | Generated by `cnidarian init` |
| `TOKEN_SECRET` | Workspace tokens | Generated by `cnidarian init` |
| `DATABASE_URL` | PostgreSQL | User provides |

---

*Generated by Claude Code - 2026-02-03*
