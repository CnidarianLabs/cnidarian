# Sprint 16 Stories

## US-16-001: Vercel Configuration

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Create `apps/web/vercel.json` with Next.js config
- [ ] Create `packages/api/vercel.json` for serverless API
- [ ] Configure environment variable handling
- [ ] Document Vercel Postgres integration (users bring own DB)
- [ ] Create deploy button for GitHub README
- [ ] Test deployment end-to-end
- [ ] Document environment variable setup in Vercel dashboard

### Test Plan (RED)
```bash
# Verify Vercel configs exist and are valid
cat apps/web/vercel.json | jq .
cat packages/api/vercel.json | jq .
# Expected: Valid JSON

# Test deployment
vercel --prod
curl https://your-app.vercel.app/api/health
# Expected: 200 OK
```

---

## US-16-002: Data Protection Audit

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Ensure .env files are gitignored
- [ ] Ensure *.db and *.sqlite are gitignored
- [ ] Ensure ~/.cnidarian/ is documented as user data location
- [ ] Verify no secrets committed to git history
- [ ] Add data privacy section to README
- [ ] Add data export/delete instructions
- [ ] Document that cloud API requires user's own database

### Test Plan (RED)
```bash
# Verify gitignore is complete
cat .gitignore | grep -E "\.env|\.db|\.sqlite"
# Expected: All patterns present

# Verify no secrets in history
git log -p --all | grep "jellyfish-dev-secret"
# Expected: 0 results
```

---

## US-16-003: Docker Compose Cleanup

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Create `docker-compose.yml` - Production defaults (no secrets)
- [ ] Create `docker-compose.dev.yml` - Development overrides
- [ ] Create `docker-compose.test.yml` - Testing configuration
- [ ] Remove all default passwords from production compose
- [ ] Add proper health checks
- [ ] Add resource limits
- [ ] Document backup procedures

### Test Plan (RED)
```bash
# Verify no hardcoded secrets in production compose
grep -E "password.*:" docker-compose.yml | grep -v "\${" | grep -v "^\s*#"
# Expected: 0 results

# Verify compose files validate
docker-compose -f docker-compose.yml config
docker-compose -f docker-compose.dev.yml config
docker-compose -f docker-compose.test.yml config
# Expected: All valid
```

---

## US-16-004: README Revision

**Points**: 5
**Status**: Pending

### Task Breakdown

- [ ] Complete rewrite for Cnidarian branding
- [ ] Add Quick Start section (3 commands)
- [ ] Document all installation methods (npm, pip, source)
- [ ] Create environment variables reference table
- [ ] Add deployment section (Docker, Vercel, self-hosted)
- [ ] Add data privacy section
- [ ] Add contributing guidelines
- [ ] Add links to docs.cnidarian.org

### Test Plan (RED)
```bash
# Verify no old branding
grep -i "jellyfish" README.md
# Expected: 0 results

# Verify sections exist
grep "Quick Start" README.md
grep "Installation" README.md
grep "Configuration" README.md
grep "Data Privacy" README.md
# Expected: All found

# Verify links work
markdown-link-check README.md
# Expected: All valid
```

---

## US-16-005: System Prompt Optimization

**Points**: 2
**Status**: Pending

### Task Breakdown

- [ ] Review and optimize SOUL.md for Cnidarian branding
- [ ] Reduce ETHICS.md to under 500 tokens
- [ ] Make AGENTS.md modular (core vs extended)
- [ ] Remove "jellyfish" references from templates
- [ ] Test prompts with various models
- [ ] Document customization options

### Test Plan (RED)
```bash
# Verify token reduction
wc -w packages/core/templates/*.md
# Expected: SOUL.md < 500, ETHICS.md < 400, AGENTS.md < 800

# Verify no old branding
grep -ri "jellyfish" packages/core/templates/
# Expected: 0 results
```

---

## US-16-006: CI/CD Pipeline

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Create `.github/workflows/ci.yml` for tests
- [ ] Create `.github/workflows/publish.yml` for npm publishing
- [ ] Add pre-commit hooks via husky
- [ ] Configure lint-staged for formatting
- [ ] Add branch protection rules documentation
- [ ] Set up automated releases

### Test Plan (RED)
```bash
# Verify workflow files exist
ls .github/workflows/ci.yml
ls .github/workflows/publish.yml
# Expected: Files exist

# Verify husky configured
ls .husky/pre-commit
# Expected: File exists

# Verify lint-staged in package.json
cat package.json | jq '.["lint-staged"]'
# Expected: Configuration present
```
