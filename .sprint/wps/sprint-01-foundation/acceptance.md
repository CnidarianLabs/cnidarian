# Sprint 01 Acceptance Criteria

## Overall Acceptance

The sprint is complete when:

1. **Monorepo works**: `pnpm install` and `pnpm build` succeed from root
2. **Core package builds**: `packages/core/dist/` contains ESM and CJS bundles
3. **Tests pass**: `pnpm test` runs without failures
4. **Coverage works**: `pnpm test -- --coverage` generates report
5. **Templates load**: `loadTemplate('AGENTS.md')` returns content

---

## Story-Level Criteria

### US-01-001: Initialize Monorepo
- [ ] `pnpm-workspace.yaml` exists and is valid YAML
- [ ] `pnpm install` completes without errors
- [ ] `pnpm list --recursive` shows workspace packages

### US-01-002: Create Core Package
- [ ] Package name is `@cnidarian/core`
- [ ] TypeScript compiles without errors
- [ ] All types are exported from `src/index.ts`
- [ ] Tests cover all exported types

### US-01-003: Configure Build Tooling
- [ ] `pnpm build` produces `dist/index.js`
- [ ] `dist/index.d.ts` contains type declarations
- [ ] ESM import works: `import { X } from '@cnidarian/core'`
- [ ] CJS require works: `const { X } = require('@cnidarian/core')`

### US-01-004: Configure Testing Framework
- [ ] `pnpm test` runs all package tests
- [ ] Tests run in parallel for speed
- [ ] Coverage report generated at `coverage/`
- [ ] Watch mode works: `pnpm test -- --watch`

### US-01-005: Migrate Existing Files
- [ ] Templates copied to `packages/core/templates/`
- [ ] `loadTemplate(name)` function exists
- [ ] Function throws clear error for missing templates
- [ ] Tests verify template content

---

## Verification Commands

```bash
# 1. Install dependencies
pnpm install

# 2. Build all packages
pnpm build

# 3. Run tests
pnpm test

# 4. Check coverage
pnpm test -- --coverage

# 5. Verify template loading
node -e "require('@cnidarian/core').loadTemplate('AGENTS.md').then(console.log)"
```

---

## Definition of Done Checklist

- [ ] All acceptance criteria above met
- [ ] No TypeScript errors (`pnpm tsc --noEmit`)
- [ ] No ESLint warnings (if configured)
- [ ] README.md updated in core package
- [ ] Changes committed with descriptive message
