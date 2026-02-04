# Channel Adapters

## Supported Channels

| Channel | Status | Requirements |
|---------|--------|--------------|
| Telegram | ✅ Ready | Bot token |
| Discord | ✅ Ready | Bot token, App ID |
| WhatsApp | ✅ Ready | Meta Business API |
| Webhook | ✅ Ready | - |

## Telegram Setup

1. Create a bot via @BotFather
2. Set `TELEGRAM_BOT_TOKEN` environment variable
3. Configure webhook URL

```bash
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
```

## Discord Setup

1. Create application at Discord Developer Portal
2. Create bot and get token
3. Set environment variables

```bash
DISCORD_BOT_TOKEN=...
DISCORD_APPLICATION_ID=...
```

## WhatsApp Setup

1. Register for Meta Business API
2. Complete business verification
3. Set environment variables

```bash
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_VERIFY_TOKEN=...
```

See [Adding Channel Adapters](../guides/channel-adapters.md) for custom adapters.
