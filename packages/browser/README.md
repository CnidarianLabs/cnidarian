# @cnidarian/browser

Sandboxed browser automation with Playwright for Cnidarian AI agents.

## Installation

```bash
npm install @cnidarian/browser
# or
pnpm add @cnidarian/browser
```

## Usage

```typescript
import { BrowserSessionManager } from '@cnidarian/browser';

// Create session manager
const manager = new BrowserSessionManager({
  headless: true,
  timeout: 30000
});

// Create a session
const session = await manager.createSession({
  agentId: 'agent-1',
  allowedDomains: ['example.com', 'docs.example.com']
});

// Navigate
await session.navigate('https://example.com');

// Take screenshot
const screenshot = await session.screenshot();

// Extract DOM
const dom = await session.extractDOM({
  selector: 'main',
  includeText: true
});

// Click element
await session.click('button.submit');

// Type text
await session.type('input[name="search"]', 'query');

// Close session
await manager.closeSession(session.id);
```

## Features

- **Sandboxed Contexts**: Isolated browser contexts per session
- **Domain Allowlist**: Restrict navigation to approved domains
- **Screenshot Capture**: Full page or element screenshots
- **DOM Extraction**: Structured DOM parsing with text content
- **User Interactions**: Click, type, scroll, hover
- **Mock Mode**: Testing without real browser

## Security

- Sessions are isolated using separate browser contexts
- Domain allowlisting prevents unauthorized navigation
- Configurable timeouts and resource limits

## Configuration

```typescript
const manager = new BrowserSessionManager({
  headless: true,
  timeout: 30000,
  mockMode: process.env.NODE_ENV === 'test',
  viewport: { width: 1920, height: 1080 }
});
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
