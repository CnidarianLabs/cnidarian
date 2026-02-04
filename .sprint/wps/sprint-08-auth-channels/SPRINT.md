# Sprint 08: Authentication & Channel Adapters

**Duration**: Week 8
**Goal**: Implement Privy authentication and connect messaging channels

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 23 |
| Completed | 0 |
| Remaining | 23 |
| Status | **PLANNED** |

---

## Stories

### Authentication (Gap 5)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-08-001 | Privy SDK Integration | 5 | TBD | PLANNED |
| US-08-002 | Auth Middleware | 3 | TBD | PLANNED |
| US-08-003 | Session Management | 3 | TBD | PLANNED |
| **Subtotal** | | **11** | | |

### Channel Adapters (Gap 8)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-08-004 | Telegram Adapter | 5 | TBD | PLANNED |
| US-08-005 | Discord Adapter | 5 | TBD | PLANNED |
| US-08-006 | Webhook Handler | 2 | TBD | PLANNED |
| **Subtotal** | | **12** | | |

---

## Definition of Done

### US-08-001: Privy SDK Integration
- [ ] Privy React SDK installed and configured
- [ ] Login modal with social options (Google, Twitter, GitHub)
- [ ] Embedded wallet creation for new users
- [ ] User profile page with linked accounts
- [ ] Logout functionality
- [ ] Tests written and passing

### US-08-002: Auth Middleware
- [ ] JWT validation middleware for API
- [ ] Extract user ID from Privy token
- [ ] Protected routes require authentication
- [ ] Public routes (health, docs) remain accessible
- [ ] Rate limiting per user
- [ ] Tests written and passing

### US-08-003: Session Management
- [ ] Session stored in database
- [ ] Session expiry (7 days default)
- [ ] Refresh token flow
- [ ] Session revocation (logout)
- [ ] Active sessions list in UI
- [ ] Tests written and passing

### US-08-004: Telegram Adapter
- [ ] Bot registration with @BotFather
- [ ] Webhook endpoint for updates
- [ ] Parse incoming messages
- [ ] Route to gateway bridge
- [ ] Send responses back to user
- [ ] Handle media (photos, documents)
- [ ] Tests written and passing

### US-08-005: Discord Adapter
- [ ] Discord.js bot setup
- [ ] Gateway connection with intents
- [ ] Message event handling
- [ ] Route to gateway bridge
- [ ] Send responses back to channel
- [ ] Handle embeds and attachments
- [ ] Tests written and passing

### US-08-006: Webhook Handler
- [ ] Generic webhook endpoint
- [ ] Signature verification per platform
- [ ] Deduplicate events
- [ ] Queue for reliability
- [ ] Retry failed deliveries
- [ ] Tests written and passing

---

## Technical Architecture

### Privy Integration

```typescript
// apps/web/src/app/providers.tsx
import { PrivyProvider } from '@privy-io/react-auth';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
      config={{
        loginMethods: ['google', 'twitter', 'github', 'wallet'],
        appearance: {
          theme: 'dark',
          accentColor: '#6366f1',
        },
        embeddedWallets: {
          createOnLogin: 'users-without-wallets',
        },
      }}
    >
      {children}
    </PrivyProvider>
  );
}
```

### Auth Middleware

```typescript
// packages/api/src/middleware/auth.ts
import { PrivyClient } from '@privy-io/server-auth';

const privy = new PrivyClient(
  process.env.PRIVY_APP_ID!,
  process.env.PRIVY_APP_SECRET!
);

export async function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Missing auth token' });
  }

  try {
    const claims = await privy.verifyAuthToken(token);
    req.userId = claims.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid auth token' });
  }
}
```

### Telegram Adapter

```typescript
// packages/gateway/src/adapters/telegram.ts
import { Telegraf } from 'telegraf';

export class TelegramAdapter implements ChannelAdapter {
  private bot: Telegraf;

  constructor(private bridge: GatewayBridge) {
    this.bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!);
    this.setupHandlers();
  }

  private setupHandlers() {
    this.bot.on('message', async (ctx) => {
      const message = this.parseMessage(ctx.message);
      const response = await this.bridge.processMessage(message);
      await ctx.reply(response.content);
    });
  }

  async start() {
    await this.bot.launch();
  }

  async stop() {
    this.bot.stop();
  }
}
```

### Discord Adapter

```typescript
// packages/gateway/src/adapters/discord.ts
import { Client, GatewayIntentBits } from 'discord.js';

export class DiscordAdapter implements ChannelAdapter {
  private client: Client;

  constructor(private bridge: GatewayBridge) {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
      ],
    });
    this.setupHandlers();
  }

  private setupHandlers() {
    this.client.on('messageCreate', async (message) => {
      if (message.author.bot) return;

      const parsed = this.parseMessage(message);
      const response = await this.bridge.processMessage(parsed);
      await message.reply(response.content);
    });
  }

  async start() {
    await this.client.login(process.env.DISCORD_BOT_TOKEN);
  }

  async stop() {
    await this.client.destroy();
  }
}
```

---

## Dependencies

```bash
# Auth
pnpm --filter @cnidarian/web add @privy-io/react-auth
pnpm --filter @cnidarian/api add @privy-io/server-auth

# Channels
pnpm --filter @cnidarian/gateway add telegraf discord.js
```

---

## References

- Tech Debt: `.sprint/TECH_DEBT.md` (Gap 5, Gap 8)
- Integration Roadmap: `.sprint/INTEGRATION_ROADMAP.md`
- Privy Docs: https://docs.privy.io
- Telegram Bot API: https://core.telegram.org/bots/api
- Discord.js Guide: https://discordjs.guide

---

## Blockers

- Privy API credentials required (contact Privy for app ID)
- Telegram bot token from @BotFather
- Discord application from Discord Developer Portal

---

## Notes

- Start with Telegram as primary channel
- Discord follows same pattern
- WhatsApp deferred to Sprint 13 (requires Meta Business verification)
- Social login enables on-chain identity linking in Sprint 11
