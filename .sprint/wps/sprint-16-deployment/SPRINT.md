# Sprint 16: Deployment & Documentation

**Duration**: Week 16
**Goal**: Configure Vercel deployment, finalize documentation, optimize system prompts

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 19 |
| Completed | 0 |
| Remaining | 19 |
| Status | **PLANNED** |

---

## Stories

### Deployment (Epic 16)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-16-001 | Vercel Configuration | 3 | TBD | PLANNED |
| US-16-002 | Data Protection Audit | 3 | TBD | PLANNED |
| US-16-003 | Docker Compose Cleanup | 3 | TBD | PLANNED |
| **Subtotal** | | **9** | | |

### Documentation (Epic 16)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-16-004 | README Revision | 5 | TBD | PLANNED |
| US-16-005 | System Prompt Optimization | 2 | TBD | PLANNED |
| **Subtotal** | | **7** | | |

### Final Polish (Epic 16)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-16-006 | CI/CD Pipeline | 3 | TBD | PLANNED |
| **Subtotal** | | **3** | | |

---

## Definition of Done

### US-16-001: Vercel Configuration
- [ ] Create `apps/web/vercel.json` with Next.js config
- [ ] Create `packages/api/vercel.json` for serverless API
- [ ] Configure environment variable handling
- [ ] Document Vercel Postgres integration (users bring own DB)
- [ ] Create deploy button for GitHub README
- [ ] Test deployment end-to-end
- [ ] Document environment variable setup in Vercel dashboard

### US-16-002: Data Protection Audit
- [ ] Ensure .env files are gitignored
- [ ] Ensure *.db and *.sqlite are gitignored
- [ ] Ensure ~/.cnidarian/ is documented as user data location
- [ ] Verify no secrets committed to git history
- [ ] Add data privacy section to README
- [ ] Add data export/delete instructions
- [ ] Document that cloud API requires user's own database

### US-16-003: Docker Compose Cleanup
- [ ] Create `docker-compose.yml` - Production defaults (no secrets)
- [ ] Create `docker-compose.dev.yml` - Development overrides
- [ ] Create `docker-compose.test.yml` - Testing configuration
- [ ] Remove all default passwords from production compose
- [ ] Add proper health checks
- [ ] Add resource limits
- [ ] Document backup procedures

### US-16-004: README Revision
- [ ] Complete rewrite for Cnidarian branding
- [ ] Add Quick Start section
- [ ] Document all installation methods (npm, pip, source)
- [ ] Create environment variables reference table
- [ ] Add deployment section (Docker, Vercel, self-hosted)
- [ ] Add data privacy section
- [ ] Add contributing guidelines
- [ ] Add links to docs.cnidarian.org

### US-16-005: System Prompt Optimization
- [ ] Review and optimize SOUL.md for Cnidarian branding
- [ ] Reduce ETHICS.md to under 500 tokens
- [ ] Make AGENTS.md modular (core vs extended)
- [ ] Remove "jellyfish" references from templates
- [ ] Test prompts with various models
- [ ] Document customization options

### US-16-006: CI/CD Pipeline
- [ ] Create `.github/workflows/ci.yml` for tests
- [ ] Create `.github/workflows/publish.yml` for npm publishing
- [ ] Add pre-commit hooks via husky
- [ ] Configure lint-staged for formatting
- [ ] Add branch protection rules documentation
- [ ] Set up automated releases

---

## Technical Details

### Vercel Configuration (apps/web)

```json
{
  "framework": "nextjs",
  "buildCommand": "pnpm build",
  "installCommand": "pnpm install",
  "outputDirectory": ".next",
  "env": {
    "NEXT_PUBLIC_API_URL": "@api_url"
  },
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" }
      ]
    }
  ]
}
```

### Vercel Configuration (packages/api)

```json
{
  "version": 2,
  "builds": [
    {
      "src": "dist/index.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "dist/index.js"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

### Data Protection (.gitignore additions)

```gitignore
# Environment files
.env
.env.local
.env.*.local
.env.production
.env.staging

# Database files
*.db
*.sqlite
*.sqlite3
data/
postgres_data/

# User data
.cnidarian/

# Secrets
*.pem
*.key
credentials.json
```

### Docker Compose Structure

```
docker/
├── docker-compose.yml          # Production (no defaults)
├── docker-compose.dev.yml      # Development overrides
├── docker-compose.test.yml     # Testing configuration
└── .env.example                # Template for users
```

### README Structure

```markdown
# 🦑 Cnidarian

> AI agents that flow naturally

[![npm version](https://badge.fury.io/js/@cnidarian%2Fsdk.svg)](https://www.npmjs.com/package/@cnidarian/sdk)
[![PyPI version](https://badge.fury.io/py/cnidarian.svg)](https://pypi.org/project/cnidarian/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Quick Start

\`\`\`bash
npm install -g @cnidarian/cli
cnidarian init
cnidarian start
cnidarian chat
\`\`\`

## What is Cnidarian?

Cnidarian is a unified AI agent distribution combining:
- 💬 **Multi-channel messaging** - Telegram, Discord, WhatsApp
- 🧠 **Semantic memory** - PostgreSQL + pgvector
- 🌐 **Browser automation** - Playwright sandboxing
- ⛓️ **Web3 accountability** - On-chain agent registry

## Installation

### CLI (Recommended)
\`\`\`bash
npm install -g @cnidarian/cli
\`\`\`

### SDK (TypeScript)
\`\`\`bash
npm install @cnidarian/sdk
\`\`\`

### SDK (Python)
\`\`\`bash
pip install cnidarian
\`\`\`

## Documentation

📚 **[docs.cnidarian.org](https://docs.cnidarian.org)**

## Cloud API

☁️ **[cnidarian.cloud](https://cnidarian.cloud)**

## Configuration

### Required Environment Variables

| Variable | Description | How to Get |
|----------|-------------|------------|
| `ENCRYPTION_KEY` | Data encryption key | `cnidarian init` |
| `JWT_SECRET` | JWT signing secret | `cnidarian init` |

### Optional Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL (uses SQLite if not set) |
| `OLLAMA_HOST` | Local LLM endpoint |
| `OPENAI_API_KEY` | OpenAI API key |

## Deployment

### Local (Docker)
\`\`\`bash
docker-compose up -d
\`\`\`

### Vercel
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/saulbuilds/cnidarian)

## Data Privacy

Your data stays on YOUR machine:
- Database runs locally (Docker or SQLite)
- No telemetry or data collection
- Cloud API requires your own database
- Export your data anytime with `cnidarian export`

## License

MIT © [Saul Loveman](https://github.com/saulbuilds)
\`\`\`

### CI/CD Workflow

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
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
      - run: pnpm install
      - run: pnpm build
      - run: pnpm test

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm lint
```

### System Prompt Optimization Goals

| Template | Current Size | Target Size | Reduction |
|----------|--------------|-------------|-----------|
| SOUL.md | ~800 tokens | ~500 tokens | 37% |
| AGENTS.md | ~1200 tokens | ~800 tokens | 33% |
| ETHICS.md | ~600 tokens | ~400 tokens | 33% |

---

## Dependencies

- Sprint 14 (rebranding)
- Sprint 15 (SDK packaging)

---

## Verification

```bash
# Vercel deployment
vercel --prod
curl https://your-app.vercel.app/api/health

# Data protection
grep -r "jellyfish" .env*  # Should be empty
git log --all --full-history -- "*.env"  # Should be empty

# Docker compose
docker-compose -f docker-compose.yml config  # Validate
docker-compose up -d && docker-compose ps    # All healthy

# README links
markdown-link-check README.md

# System prompts
wc -w packages/core/templates/*.md  # Check word counts
```

---

## Domains & Infrastructure

| Domain | Purpose | Provider |
|--------|---------|----------|
| cnidarian.org | Main website | Vercel |
| docs.cnidarian.org | Documentation | GitBook |
| cnidarian.cloud | Cloud API | Vercel |
| api.cnidarian.cloud | REST API | Vercel Functions |

---

## Notes

- Vercel deployment is BYOD (Bring Your Own Database)
- Users can use Vercel Postgres, Supabase, or any PostgreSQL
- System prompts should be easily customizable
- This is the final sprint before v1.0.0 release
