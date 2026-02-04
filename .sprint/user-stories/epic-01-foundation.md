# Epic 01: Foundation

**Goal**: Set up monorepo structure and shared tooling.

---

## User Stories

### US-01-001: Initialize Monorepo
**As a** developer
**I want** a pnpm workspace configured
**So that** I can manage multiple packages with shared dependencies

**Acceptance Criteria**:
- [ ] `pnpm-workspace.yaml` exists at repo root
- [ ] `packages/` directory created
- [ ] Root `package.json` with workspace scripts
- [ ] `pnpm install` works from root

**Test Cases**:
```bash
# Verify workspace
pnpm -v
pnpm install
pnpm list --recursive
```

---

### US-01-002: Create Core Package
**As a** developer
**I want** a `@cnidarian/core` package with shared types
**So that** all packages use consistent interfaces

**Acceptance Criteria**:
- [ ] `packages/core/package.json` with name `@cnidarian/core`
- [ ] `packages/core/tsconfig.json` extending root config
- [ ] `packages/core/src/types.ts` with base types
- [ ] `packages/core/src/index.ts` exporting all types
- [ ] Package builds without errors

**Test Cases**:
```typescript
// packages/core/tests/types.test.ts
import { AgentConfig, MemoryEntry, Message } from '../src';

it('exports AgentConfig type', () => {
  const config: AgentConfig = { id: 'test', name: 'Test Agent' };
  expect(config.id).toBe('test');
});
```

---

### US-01-003: Configure Build Tooling
**As a** developer
**I want** tsup configured for building packages
**So that** I get both ESM and CJS outputs

**Acceptance Criteria**:
- [ ] `tsup.config.ts` in each package
- [ ] `pnpm build` produces `dist/` with index.js and index.d.ts
- [ ] ESM and CJS both work
- [ ] Source maps generated

**Test Cases**:
```bash
pnpm build
ls packages/core/dist/
node -e "require('@cnidarian/core')"
```

---

### US-01-004: Configure Testing Framework
**As a** developer
**I want** Vitest configured for all packages
**So that** I can write and run tests consistently

**Acceptance Criteria**:
- [ ] `vitest.config.ts` at root
- [ ] `pnpm test` runs all package tests
- [ ] Coverage reports generated
- [ ] Watch mode works

**Test Cases**:
```bash
pnpm test
pnpm test -- --coverage
pnpm test -- --watch
```

---

### US-01-005: Migrate Existing Files
**As a** developer
**I want** existing agent templates in `packages/core/templates/`
**So that** they're versioned with the code

**Acceptance Criteria**:
- [ ] `AGENTS.md`, `SOUL.md`, `ETHICS.md` copied (not moved) to templates
- [ ] Template loading utility function
- [ ] Original files remain in repo root (still used by OpenClaw)

**Test Cases**:
```typescript
import { loadTemplate } from '@cnidarian/core';

it('loads AGENTS template', async () => {
  const content = await loadTemplate('AGENTS.md');
  expect(content).toContain('CRITICAL SECURITY RULES');
});
```

---

## Dependencies

None (this is the foundation).

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-01-001 | 2 | Standard setup |
| US-01-002 | 3 | Type definitions need thought |
| US-01-003 | 2 | tsup is straightforward |
| US-01-004 | 2 | Vitest is straightforward |
| US-01-005 | 1 | Simple file operations |
| **Total** | **10** | |

---

## Sprint Assignment

**Sprint 01**: All stories in this epic
