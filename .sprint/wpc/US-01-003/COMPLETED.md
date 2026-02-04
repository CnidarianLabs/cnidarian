# US-01-003: Configure Build Tooling

**Story**: As a developer, I want tsup configured for building packages, so that I get both ESM and CJS outputs.

**Sprint**: 01 - Foundation
**Points**: 2
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/core/tsup.config.ts` - Build configuration

### Acceptance Criteria Met
- [x] `tsup.config.ts` in each package
- [x] `pnpm build` produces `dist/` with index.js and index.d.ts
- [x] ESM and CJS both work
- [x] Source maps generated

---

## Configuration

### tsup.config.ts (standard for all packages)
```typescript
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2022',
});
```

---

## Build Output

```
packages/core/dist/
├── index.js       # ESM
├── index.cjs      # CommonJS
├── index.d.ts     # TypeScript declarations
├── index.d.cts    # CTS declarations
├── index.js.map   # Source map
└── index.cjs.map  # Source map
```

---

## Verification

```bash
pnpm build
# ✅ ESM dist/index.js
# ✅ CJS dist/index.cjs
# ✅ DTS dist/index.d.ts

# Test CJS import
node -e "console.log(require('@cnidarian/core'))"
# ✅ Exports visible
```

---

## Notes

- tsup provides fast builds via esbuild
- Dual format (ESM + CJS) for compatibility
- Source maps enable debugging in consumers
