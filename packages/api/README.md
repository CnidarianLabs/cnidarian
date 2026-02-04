# @cnidarian/api

Express REST API for Cnidarian agent management.

## Installation

```bash
npm install @cnidarian/api
# or
pnpm add @cnidarian/api
```

## Usage

```typescript
import { createApp, startServer } from '@cnidarian/api';

// Create Express app
const app = createApp({
  cors: {
    origin: 'http://localhost:3000',
    credentials: true
  }
});

// Start server (validates secrets at startup)
const { server, close } = await startServer(app, 3001);

// Graceful shutdown
process.on('SIGTERM', async () => {
  await close();
});
```

## API Endpoints

### Agents

- `GET /api/agents` - List agents
- `POST /api/agents` - Create agent
- `GET /api/agents/:id` - Get agent
- `PUT /api/agents/:id` - Update agent
- `DELETE /api/agents/:id` - Delete agent
- `POST /api/agents/:id/message` - Send message

### Sessions

- `GET /api/sessions` - List sessions
- `POST /api/sessions` - Create session
- `DELETE /api/sessions/:id` - End session

### Keys

- `GET /api/keys` - List API keys
- `POST /api/keys` - Create API key
- `DELETE /api/keys/:id` - Revoke key

### WebSocket

- `ws://localhost:3001/ws/agents/:id` - Real-time agent communication

## Security

Requires these environment variables at startup:

```bash
ENCRYPTION_KEY=your-32-char-encryption-key
JWT_SECRET=your-32-char-jwt-secret
TOKEN_SECRET=your-32-char-token-secret
```

Generate with: `npx cnidarian init`

## Features

- **Secret Validation**: Fails fast if secrets missing
- **AES-256-GCM Encryption**: Secure key storage
- **WebSocket Support**: Real-time streaming
- **Helmet Security Headers**: XSS/CSP protection
- **Privy Authentication**: Web3 auth support

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
