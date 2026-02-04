# Package Architecture

## Package Dependency Graph

```
@cnidarian/core
    ↑
    ├── @cnidarian/memory
    │       ↑
    │       └── @cnidarian/orchestrator
    │               ↑
    │               ├── @cnidarian/gateway
    │               ├── @cnidarian/browser
    │               └── @cnidarian/ide
    │
    └── @cnidarian/api (depends on all packages)
```

## Package Summary

| Package | Size | Tests | Dependencies |
|---------|------|-------|--------------|
| core | ~5KB | 18 | zod |
| memory | ~15KB | 53 | drizzle, pgvector |
| orchestrator | ~30KB | 214 | langgraph, zod |
| gateway | ~20KB | 86 | eventemitter3 |
| browser | ~10KB | 144 | playwright |
| ide | ~12KB | 104 | - |
| api | ~25KB | 238 | express, ws |
| auth | ~8KB | - | wagmi, viem |

## Build Order

```bash
# Build in dependency order
pnpm --filter @cnidarian/core build
pnpm --filter @cnidarian/memory build
pnpm --filter @cnidarian/orchestrator build
pnpm --filter @cnidarian/gateway build
pnpm --filter @cnidarian/browser build
pnpm --filter @cnidarian/ide build
pnpm --filter @cnidarian/api build
pnpm --filter @cnidarian/auth build

# Or build all at once (pnpm handles order)
pnpm build
```

## Package Details

See individual package documentation:

- [@cnidarian/core](../packages/core.md)
- [@cnidarian/memory](../packages/memory.md)
- [@cnidarian/orchestrator](../packages/orchestrator.md)
- [@cnidarian/gateway](../packages/gateway.md)
- [@cnidarian/browser](../packages/browser.md)
- [@cnidarian/ide](../packages/ide.md)
- [@cnidarian/api](../packages/api.md)
- [@cnidarian/auth](../packages/auth.md)
