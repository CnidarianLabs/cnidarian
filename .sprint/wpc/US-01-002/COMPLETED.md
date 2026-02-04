# US-01-002: Create Core Package

**Story**: As a developer, I want a `@cnidarian/core` package with shared types, so that all packages use consistent interfaces.

**Sprint**: 01 - Foundation
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/core/package.json` - Package configuration
- `/packages/core/tsconfig.json` - TypeScript configuration
- `/packages/core/tsup.config.ts` - Build configuration
- `/packages/core/src/index.ts` - Public exports
- `/packages/core/src/types.ts` - Core type definitions
- `/packages/core/tests/types.test.ts` - Type tests

### Acceptance Criteria Met
- [x] `packages/core/package.json` with name `@cnidarian/core`
- [x] `packages/core/tsconfig.json` extending root config
- [x] `packages/core/src/types.ts` with base types
- [x] `packages/core/src/index.ts` exporting all types
- [x] Package builds without errors

---

## Types Defined

```typescript
// Channel types
export type Channel = 'telegram' | 'discord' | 'whatsapp' | 'api' | 'cli';

// Agent configuration
export interface AgentConfig {
  id: string;
  name: string;
  systemPrompt?: string;
  persona?: string;
  tools?: string[];
  maxTokens?: number;
}

// Message types
export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  name?: string;
  toolCallId?: string;
}

// Memory types
export interface MemoryEntry {
  id: string;
  agentId: string;
  content: string;
  embedding?: number[];
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

// Tool types
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  toolCallId: string;
  output: unknown;
  error?: string;
}

// Session state
export interface SessionState {
  messages: Message[];
  memories?: MemoryEntry[];
  metadata?: Record<string, unknown>;
}
```

---

## Test Results

```
✓ tests/types.test.ts (18 tests)
  ✓ AgentConfig > has required fields
  ✓ AgentConfig > allows optional fields
  ✓ Message > supports all roles
  ✓ MemoryEntry > has required fields
  ✓ ToolCall > validates arguments
  ... (18 passing)
```

---

## Notes

- Types use Zod for runtime validation
- All types exported from package root
- Follows TypeScript strict mode
