# US-07-001: Connect Dashboard to API

**Status**: COMPLETE
**Started**: 2026-02-02
**Completed**: 2026-02-02

---

## Task Breakdown

### Phase 1: Setup (RED) ✓
- [x] Install TanStack Query dependencies
- [x] Create API client module
- [x] Write tests for hooks (23 tests)

### Phase 2: Implementation (GREEN) ✓
- [x] Set up QueryClient in providers
- [x] Create agent hooks (useAgents, useAgent, useCreateAgent, etc.)
- [x] Update agents page to use hooks
- [x] Create agent card component
- [x] Create create/edit/delete modals

### Phase 3: Refactor ✓
- [x] TypeScript passes
- [x] All tests passing

---

## Files Created/Modified

### New Files
- `apps/web/src/lib/api.ts` - API client and types
- `apps/web/src/hooks/useAgents.ts` - TanStack Query hooks
- `apps/web/src/components/ui/modal.tsx` - Reusable modal component
- `apps/web/src/components/agents/agent-card.tsx` - Agent display card
- `apps/web/src/components/agents/create-agent-modal.tsx` - Create form
- `apps/web/src/components/agents/edit-agent-modal.tsx` - Edit form
- `apps/web/src/components/agents/delete-agent-dialog.tsx` - Delete confirmation
- `apps/web/src/components/agents/index.ts` - Barrel export
- `apps/web/tests/setup.ts` - MSW test setup
- `apps/web/tests/lib/api.test.ts` - API client tests (11 tests)
- `apps/web/tests/hooks/useAgents.test.tsx` - Hook tests (12 tests)
- `apps/web/vitest.config.ts` - Vitest configuration

### Modified Files
- `apps/web/package.json` - Added dependencies and test script
- `apps/web/src/app/providers.tsx` - Added QueryClientProvider
- `apps/web/src/app/agents/page.tsx` - Complete rewrite with hooks

---

## Test Results

```
✓ tests/lib/api.test.ts (11 tests) 33ms
✓ tests/hooks/useAgents.test.tsx (12 tests) 612ms

Test Files  2 passed (2)
     Tests  23 passed (23)
```
