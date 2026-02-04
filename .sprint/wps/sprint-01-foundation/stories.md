# Sprint 01 Stories

## US-01-001: Initialize Monorepo

**Points**: 2
**Status**: Pending

### Task Breakdown

- [ ] Create `pnpm-workspace.yaml`
- [ ] Create root `package.json`
- [ ] Create `packages/` directory
- [ ] Run `pnpm install` successfully

### Test Plan (RED)
```bash
# Verify workspace setup
pnpm -v
pnpm install
pnpm list --recursive
```

---

## US-01-002: Create Core Package

**Points**: 3
**Status**: Pending

### Task Breakdown

- [ ] Create `packages/core/package.json`
- [ ] Create `packages/core/tsconfig.json`
- [ ] Define base types in `src/types.ts`
- [ ] Create `src/index.ts` with exports
- [ ] Write unit tests

### Test Plan (RED)
```typescript
// packages/core/tests/types.test.ts
import { AgentConfig, MemoryEntry, Message } from '../src';

describe('Core Types', () => {
  it('exports AgentConfig type', () => {
    const config: AgentConfig = { id: 'test', name: 'Test Agent' };
    expect(config.id).toBe('test');
  });

  it('exports Message type', () => {
    const msg: Message = { role: 'user', content: 'Hello' };
    expect(msg.role).toBe('user');
  });
});
```

---

## US-01-003: Configure Build Tooling

**Points**: 2
**Status**: Pending

### Task Breakdown

- [ ] Create `tsup.config.ts` in core package
- [ ] Configure ESM and CJS output
- [ ] Add build script to package.json
- [ ] Verify build produces dist/

### Test Plan (RED)
```bash
pnpm build
ls packages/core/dist/
# Expected: index.js, index.d.ts, index.cjs
```

---

## US-01-004: Configure Testing Framework

**Points**: 2
**Status**: Pending

### Task Breakdown

- [ ] Create `vitest.config.ts` at root
- [ ] Configure workspace test paths
- [ ] Add test scripts to root package.json
- [ ] Verify coverage reporting works

### Test Plan (RED)
```bash
pnpm test
pnpm test -- --coverage
```

---

## US-01-005: Migrate Existing Files

**Points**: 1
**Status**: Pending

### Task Breakdown

- [ ] Create `packages/core/templates/`
- [ ] Copy AGENTS.md, SOUL.md, ETHICS.md
- [ ] Create template loading utility
- [ ] Write tests for template loading

### Test Plan (RED)
```typescript
import { loadTemplate } from '@cnidarian/core';

it('loads AGENTS template', async () => {
  const content = await loadTemplate('AGENTS.md');
  expect(content).toContain('CRITICAL SECURITY RULES');
});
```
