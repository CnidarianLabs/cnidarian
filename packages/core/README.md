# @cnidarian/core

Shared types and utilities for Cnidarian AI agents.

## Installation

```bash
npm install @cnidarian/core
# or
pnpm add @cnidarian/core
```

## Usage

```typescript
import {
  AgentConfig,
  Message,
  Memory,
  AgentConfigSchema
} from '@cnidarian/core';

// Validate configuration with Zod schemas
const config = AgentConfigSchema.parse({
  name: 'my-agent',
  model: 'gpt-4',
  systemPrompt: 'You are a helpful assistant.'
});

// Type-safe message handling
const message: Message = {
  role: 'user',
  content: 'Hello!'
};
```

## Features

- **Zod Schemas**: Type-safe validation for all Cnidarian types
- **TypeScript Types**: Full TypeScript support with type inference
- **Template Utilities**: Load and parse agent templates (SOUL.md, AGENTS.md, ETHICS.md)

## API Reference

### Types

- `AgentConfig` - Agent configuration
- `Message` - Chat message format
- `Memory` - Memory storage format
- `Session` - User session data

### Functions

- `loadTemplate(name: string)` - Load an agent template file

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
