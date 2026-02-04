# Installation

## Clone the Repository

```bash
git clone https://github.com/your-org/cnidarian.git
cd cnidarian
```

## Install Dependencies

Cnidarian uses pnpm for package management:

```bash
# Install pnpm if not already installed
npm install -g pnpm

# Install all dependencies
pnpm install
```

## Start Services

Start the required services with Docker Compose:

```bash
# Start PostgreSQL with pgvector
docker-compose up -d postgres

# Start all services including API and web dashboard
docker-compose --profile app up -d
```

## Environment Configuration

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Key environment variables:

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `OLLAMA_HOST` | Ollama API endpoint | For local LLM |
| `OPENAI_API_KEY` | OpenAI API key | For OpenAI models |
| `ANTHROPIC_API_KEY` | Anthropic API key | For Claude models |
| `TELEGRAM_BOT_TOKEN` | Telegram bot token | For Telegram adapter |
| `DISCORD_BOT_TOKEN` | Discord bot token | For Discord adapter |

## Build Packages

Build all packages:

```bash
pnpm build
```

## Run Tests

Verify everything is working:

```bash
# Run all tests
pnpm test

# Run specific package tests
pnpm --filter @cnidarian/orchestrator test
```

## Development Mode

Start the development servers:

```bash
# Start API server (port 3001)
pnpm --filter @cnidarian/api dev

# Start web dashboard (port 3000)
pnpm --filter web dev
```

## Verification

Open your browser to:
- Dashboard: http://localhost:3000
- API Health: http://localhost:3001/health

You should see:
```json
{
  "status": "ok",
  "timestamp": "2026-02-03T...",
  "version": "0.1.0"
}
```

## Next Steps

Now that you have Cnidarian installed, continue to the [Quick Start](quickstart.md) guide.
