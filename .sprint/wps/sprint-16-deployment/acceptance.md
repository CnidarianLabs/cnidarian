# Sprint 16 Acceptance Criteria

## US-16-001: Vercel Configuration

### Acceptance Tests
```bash
# Vercel config exists for web app
cat apps/web/vercel.json
# Expected: Valid JSON with framework: "nextjs"

# Vercel config exists for API
cat packages/api/vercel.json
# Expected: Valid JSON with builds and routes

# Deployment works
vercel --prod
# Expected: Successful deployment

# Health check works
curl https://your-app.vercel.app/api/health
# Expected: 200 OK
```

### Manual Verification
- [ ] `apps/web/vercel.json` created
- [ ] `packages/api/vercel.json` created
- [ ] Environment variable handling documented
- [ ] Vercel Postgres integration documented
- [ ] Deploy button in README
- [ ] End-to-end deployment tested

---

## US-16-002: Data Protection Audit

### Acceptance Tests
```bash
# .env files are gitignored
grep "\.env" .gitignore
# Expected: .env, .env.local, .env.*.local

# Database files are gitignored
grep "\.db\|\.sqlite" .gitignore
# Expected: *.db, *.sqlite

# No .env files committed
git log --all --full-history -- "*.env"
# Expected: Empty

# No secrets in git history
git log -p --all | grep -i "jellyfish-dev-secret\|change-me"
# Expected: 0 results (or requires git-filter-repo)
```

### Manual Verification
- [ ] .env files gitignored
- [ ] *.db and *.sqlite gitignored
- [ ] ~/.cnidarian/ documented as user data location
- [ ] No secrets in git history
- [ ] Data privacy section in README
- [ ] Data export/delete instructions documented

---

## US-16-003: Docker Compose Cleanup

### Acceptance Tests
```bash
# Production compose validates
docker-compose -f docker-compose.yml config
# Expected: Valid YAML, no errors

# No default secrets in production
grep -E "password|secret" docker-compose.yml | grep -v "^\s*#"
# Expected: Only ${ENV_VAR} references, no defaults

# Development compose works
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
docker-compose ps
# Expected: All services healthy

# Test compose works
docker-compose -f docker-compose.test.yml up -d
# Expected: Test services start
```

### Manual Verification
- [ ] `docker-compose.yml` - Production (no defaults)
- [ ] `docker-compose.dev.yml` - Development overrides
- [ ] `docker-compose.test.yml` - Testing configuration
- [ ] Health checks added
- [ ] Resource limits configured
- [ ] Backup procedures documented

---

## US-16-004: README Revision

### Acceptance Tests
```bash
# No jellyfish references
grep -i "jellyfish" README.md
# Expected: 0 results

# Quick start section exists
grep -A 10 "Quick Start" README.md
# Expected: npm install, cnidarian init, cnidarian start

# Environment variables documented
grep "ENCRYPTION_KEY" README.md
# Expected: Found in configuration section

# Links work
markdown-link-check README.md
# Expected: All links valid
```

### Manual Verification
- [ ] Complete rewrite for Cnidarian branding
- [ ] Quick Start section with 3 commands
- [ ] All installation methods documented
- [ ] Environment variables reference table
- [ ] Deployment section (Docker, Vercel)
- [ ] Data privacy section
- [ ] Contributing guidelines
- [ ] Links to docs.cnidarian.org

---

## US-16-005: System Prompt Optimization

### Acceptance Tests
```bash
# Check token reduction
wc -w packages/core/templates/SOUL.md
# Expected: < 500 words (down from ~800)

wc -w packages/core/templates/ETHICS.md
# Expected: < 400 words (down from ~600)

wc -w packages/core/templates/AGENTS.md
# Expected: < 800 words (down from ~1200)

# No jellyfish references
grep -ri "jellyfish" packages/core/templates/
# Expected: 0 results
```

### Manual Verification
- [ ] SOUL.md optimized for Cnidarian branding
- [ ] ETHICS.md under 500 tokens
- [ ] AGENTS.md modular (core vs extended)
- [ ] No "jellyfish" references
- [ ] Prompts tested with various models
- [ ] Customization options documented

---

## US-16-006: CI/CD Pipeline

### Acceptance Tests
```bash
# CI workflow exists
cat .github/workflows/ci.yml
# Expected: Valid YAML with test job

# Publish workflow exists
cat .github/workflows/publish.yml
# Expected: Valid YAML with npm publish

# Pre-commit hooks configured
cat .husky/pre-commit
# Expected: lint-staged command

# Lint-staged configured
cat package.json | jq '.["lint-staged"]'
# Expected: Configuration object
```

### Manual Verification
- [ ] `.github/workflows/ci.yml` for tests
- [ ] `.github/workflows/publish.yml` for npm
- [ ] Pre-commit hooks via husky
- [ ] lint-staged for formatting
- [ ] Branch protection rules documented
- [ ] Automated releases configured
