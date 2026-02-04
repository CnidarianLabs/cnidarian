# Test-Driven Development Guide

This document outlines the red-green-refactor workflow for Cnidarian development.

---

## Philosophy

> "Write tests that would have caught the bugs you've shipped."

TDD isn't about 100% coverage. It's about:
1. **Confidence** to refactor
2. **Documentation** through examples
3. **Design pressure** toward simplicity

---

## Red-Green-Refactor Cycle

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│    ┌───────┐         ┌───────┐         ┌──────────┐        │
│    │  RED  │ ──────▶ │ GREEN │ ──────▶ │ REFACTOR │        │
│    └───────┘         └───────┘         └────┬─────┘        │
│        │                                     │              │
│        └─────────────────────────────────────┘              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### RED: Write a Failing Test
- Test describes desired behavior
- Test should fail for the right reason
- One assertion per test (usually)

### GREEN: Make It Pass
- Write the minimum code to pass
- Don't optimize yet
- "Fake it till you make it" is okay

### REFACTOR: Clean Up
- Remove duplication
- Improve names
- Extract functions
- **Keep tests green!**

---

## Test Structure

### File Organization
```
packages/memory/
├── src/
│   ├── client.ts
│   ├── search.ts
│   └── schema.ts
└── tests/
    ├── client.test.ts
    ├── search.test.ts
    └── fixtures/
        └── test-data.json
```

### Test File Template
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MemoryClient } from '../src/client';

describe('MemoryClient', () => {
  let client: MemoryClient;

  beforeEach(async () => {
    client = await MemoryClient.create({ dbUrl: process.env.TEST_DB_URL });
  });

  afterEach(async () => {
    await client.close();
  });

  describe('store()', () => {
    it('stores a memory with embedding', async () => {
      // Arrange
      const content = 'Test memory content';

      // Act
      const result = await client.store({ content });

      // Assert
      expect(result.id).toBeDefined();
      expect(result.embedding).toHaveLength(1536);
    });

    it('throws on empty content', async () => {
      await expect(client.store({ content: '' }))
        .rejects.toThrow('Content cannot be empty');
    });
  });
});
```

---

## Testing Patterns

### 1. Arrange-Act-Assert (AAA)
```typescript
it('searches by similarity', async () => {
  // Arrange
  await client.store({ content: 'The sky is blue' });
  await client.store({ content: 'Water is wet' });

  // Act
  const results = await client.search('What color is the sky?');

  // Assert
  expect(results[0].content).toContain('sky');
});
```

### 2. Given-When-Then (BDD style)
```typescript
it('given a user message, when processed, then returns response', async () => {
  // Given
  const message = { text: 'Hello', userId: 'user-1' };

  // When
  const response = await orchestrator.process(message);

  // Then
  expect(response.text).toBeDefined();
  expect(response.agentId).toBe('sauls_bizdev');
});
```

### 3. Test Doubles

**Mocks**: Verify interactions
```typescript
const mockLLM = vi.fn().mockResolvedValue({ text: 'Response' });
orchestrator.setLLM(mockLLM);
await orchestrator.process(message);
expect(mockLLM).toHaveBeenCalledWith(expect.objectContaining({ prompt: message.text }));
```

**Stubs**: Provide canned responses
```typescript
const stubBrowser = {
  navigate: async () => ({ screenshot: Buffer.from('...') }),
  extract: async () => ({ text: 'Page content' }),
};
```

**Fakes**: Simplified implementations
```typescript
class FakeMemoryStore {
  private memories = new Map();
  async store(m) { this.memories.set(m.id, m); return m; }
  async search(q) { return Array.from(this.memories.values()); }
}
```

---

## What to Test

### Unit Tests (fast, isolated)
- Pure functions
- Business logic
- Data transformations
- Error handling

### Integration Tests (slower, with dependencies)
- Database queries
- API endpoints
- Message processing pipeline
- Checkpoint save/restore

### E2E Tests (slowest, full system)
- User flows (send message → get response)
- Browser automation
- IDE operations
- Multi-agent scenarios

---

## Test Coverage Guidelines

### Must Test
- Public API functions
- Error paths
- Edge cases (empty input, max size, etc.)
- Security-sensitive operations

### Should Test
- Happy paths
- Configuration variations
- Concurrency scenarios

### Optional
- Private functions (test through public API)
- Logging output
- UI rendering

---

## Testing Tools

### Test Runner: Vitest
```bash
# Run all tests
pnpm test

# Run specific package
pnpm --filter memory test

# Watch mode
pnpm test -- --watch

# Coverage report
pnpm test -- --coverage
```

### Assertions: Vitest built-in
```typescript
expect(value).toBe(expected);
expect(value).toEqual(expected);
expect(value).toContain(item);
expect(fn).toThrow(error);
expect(promise).resolves.toBe(expected);
expect(promise).rejects.toThrow(error);
```

### Mocking: Vitest vi
```typescript
import { vi } from 'vitest';

const mockFn = vi.fn();
vi.spyOn(object, 'method');
vi.mock('./module');
```

---

## Sprint Integration

### Before Sprint (Planning)
1. Write acceptance criteria as test descriptions
2. Estimate based on test complexity

### During Sprint (Development)
1. Write failing test (RED)
2. Implement feature (GREEN)
3. Clean up (REFACTOR)
4. Move to next test

### After Sprint (Review)
1. Run full test suite
2. Check coverage report
3. Review test quality
4. Update test documentation

---

## Anti-Patterns to Avoid

| Anti-Pattern | Problem | Solution |
|--------------|---------|----------|
| Testing implementation | Brittle tests | Test behavior, not internals |
| Large test fixtures | Slow, hard to maintain | Generate minimal fixtures |
| Test interdependence | Order-dependent failures | Isolate each test |
| Testing frameworks | Framework already tested | Test your code |
| Ignoring flaky tests | Erode trust | Fix or delete them |

---

## Example: TDD a New Feature

**Story**: As a user, I want to search memories by date range.

### RED
```typescript
// tests/search.test.ts
it('filters memories by date range', async () => {
  await client.store({ content: 'Old memory', createdAt: new Date('2026-01-01') });
  await client.store({ content: 'New memory', createdAt: new Date('2026-02-01') });

  const results = await client.search({
    query: 'memory',
    after: new Date('2026-01-15'),
  });

  expect(results).toHaveLength(1);
  expect(results[0].content).toBe('New memory');
});
```

### GREEN
```typescript
// src/search.ts
async search(opts: SearchOptions) {
  let query = this.db.select().from(memories);

  if (opts.after) {
    query = query.where(gt(memories.createdAt, opts.after));
  }

  // ... rest of implementation
}
```

### REFACTOR
```typescript
// Extract date filtering to reusable function
const applyDateFilters = (query, opts) => {
  if (opts.after) query = query.where(gt(memories.createdAt, opts.after));
  if (opts.before) query = query.where(lt(memories.createdAt, opts.before));
  return query;
};
```

---

## Quick Reference

```bash
# Create new test file
touch packages/memory/tests/new-feature.test.ts

# Run single test file
pnpm --filter memory test -- new-feature.test.ts

# Run tests matching pattern
pnpm test -- --grep "date range"

# Generate coverage
pnpm test -- --coverage --reporter=html
```
