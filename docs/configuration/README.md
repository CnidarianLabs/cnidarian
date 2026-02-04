# Configuration

Cnidarian is highly configurable. This section covers all configuration options.

## Configuration Hierarchy

1. **Environment Variables** - Highest priority, for secrets
2. **Config Files** - Application configuration
3. **Defaults** - Built-in defaults

## Quick Reference

| Section | Description |
|---------|-------------|
| [Agents](agents.md) | Agent configuration and personas |
| [Channels](channels.md) | Telegram, Discord, WhatsApp setup |
| [Memory](memory.md) | Memory tiers and search settings |
| [Tools](tools.md) | Tool registration and permissions |

## Environment Variables

### Core

```bash
# Server
PORT=3001
NODE_ENV=production

# Database
DATABASE_URL=postgres://user:pass@host:5432/cnidarian

# Authentication
JWT_SECRET=your-32-char-secret
PRIVY_APP_ID=your-privy-app-id
```

### LLM Providers

```bash
# Ollama (local)
OLLAMA_HOST=http://localhost:11434

# OpenAI
OPENAI_API_KEY=sk-...

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

### Channel Adapters

```bash
# Telegram
TELEGRAM_BOT_TOKEN=123456:ABC...

# Discord
DISCORD_BOT_TOKEN=...
DISCORD_APPLICATION_ID=...

# WhatsApp
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_VERIFY_TOKEN=...
```

### External Services

```bash
# GitHub Actions
GITHUB_TOKEN=ghp_...

# Vercel
VERCEL_TOKEN=...
VERCEL_ORG_ID=...
```

## Config Files

### tsconfig.json

Base TypeScript configuration shared across packages.

### vitest.config.ts

Test framework configuration.

### docker-compose.yml

Docker service definitions for development and production.

## Per-Package Configuration

Each package may have additional configuration options. See the package documentation:

- [@cnidarian/memory](../packages/memory.md) - Database and embedding settings
- [@cnidarian/orchestrator](../packages/orchestrator.md) - Graph and tool settings
- [@cnidarian/gateway](../packages/gateway.md) - Adapter settings
