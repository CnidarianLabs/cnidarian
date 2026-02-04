# @cnidarian/gateway

Message gateway bridging channels to Cnidarian orchestrator.

## Installation

```bash
npm install @cnidarian/gateway
# or
pnpm add @cnidarian/gateway
```

## Usage

```typescript
import {
  GatewayBridge,
  TelegramAdapter,
  DiscordAdapter
} from '@cnidarian/gateway';

// Create orchestrator instance
const orchestrator = createOrchestrator(/* config */);

// Create gateway bridge
const gateway = new GatewayBridge({
  orchestrator,
  sessionManager: new SessionManager()
});

// Add Telegram adapter
const telegram = new TelegramAdapter({
  token: process.env.TELEGRAM_BOT_TOKEN
});
gateway.registerAdapter('telegram', telegram);

// Add Discord adapter
const discord = new DiscordAdapter({
  token: process.env.DISCORD_BOT_TOKEN
});
gateway.registerAdapter('discord', discord);

// Start gateway
await gateway.start();
```

## Features

- **Multi-Channel Support**: Telegram, Discord, WhatsApp
- **Session Management**: Per-user conversation state
- **Checkpointing**: LangGraph checkpoint integration
- **Error Recovery**: Automatic retry with backoff
- **Event-Driven**: EventEmitter3-based architecture

## Supported Channels

| Channel | Adapter | Features |
|---------|---------|----------|
| Telegram | `TelegramAdapter` | Text, images, commands |
| Discord | `DiscordAdapter` | Text, embeds, reactions |
| WhatsApp | `WhatsAppAdapter` | Text, media, templates |

## Configuration

```bash
TELEGRAM_BOT_TOKEN=your-telegram-token
DISCORD_BOT_TOKEN=your-discord-token
WHATSAPP_ACCESS_TOKEN=your-whatsapp-token
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
