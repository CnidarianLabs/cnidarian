# Vercel Deployment

Deploy Cnidarian to Vercel with the BYOD (Bring Your Own Database) model.

## Overview

Cnidarian uses a **Bring Your Own Database** model:

- **Your data stays yours**: Database runs on your infrastructure
- **No shared storage**: Each deployment is independent
- **Full control**: You manage backups, scaling, and access
- **Privacy**: AI conversations never leave your infrastructure

## Prerequisites

1. Vercel account
2. PostgreSQL database (Vercel Postgres, Neon, Supabase, or self-hosted)
3. GitHub repository with Cnidarian code

## Dashboard (Next.js)

### 1. Import Project

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your Cnidarian repository
3. Select `apps/web` as root directory

### 2. Configure Environment Variables

In Vercel Dashboard → Settings → Environment Variables:

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_API_URL` | API endpoint (e.g., `https://api.yourdomain.com`) | Yes |
| `NEXT_PUBLIC_WS_URL` | WebSocket endpoint | Yes |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Privy app ID for auth | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |

### 3. Build Settings

| Setting | Value |
|---------|-------|
| Framework | Next.js |
| Build Command | `pnpm build` |
| Output Directory | `.next` |
| Install Command | `pnpm install` |
| Node.js Version | 20.x |

## Database Setup

### Option A: Vercel Postgres

1. Go to Storage → Create Database → Postgres
2. Enable pgvector extension:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
3. Copy connection string to `DATABASE_URL`

### Option B: Neon (Recommended for serverless)

```bash
# Connection string format
DATABASE_URL=postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/cnidarian?sslmode=require
```

### Option C: Supabase

1. Create project at supabase.com
2. Enable pgvector in SQL Editor:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
3. Copy connection string from Settings → Database

## API Deployment

The API can be deployed separately:

### Vercel Functions (Serverless)

```typescript
// api/agents/[id].ts
import { createApp } from '@cnidarian/api';

const app = createApp();

export default app;
```

### Dedicated Server (Recommended)

For full functionality, deploy the API on:
- Railway
- Render
- Fly.io
- AWS ECS/Fargate

## Production Checklist

- [ ] PostgreSQL 16+ with pgvector extension
- [ ] SSL/TLS enabled (`?sslmode=require`)
- [ ] Environment variables configured
- [ ] Custom domain set up
- [ ] API backend deployed separately
- [ ] Privy authentication configured

## Troubleshooting

### Database Connection Failed

1. Verify `DATABASE_URL` format is correct
2. Ensure SSL mode is set: `?sslmode=require`
3. Check pgvector is installed:
   ```sql
   SELECT * FROM pg_extension WHERE extname = 'vector';
   ```

### Build Errors

1. Verify Node.js 20+ is used
2. Ensure pnpm lockfile is committed
3. Check all required environment variables are set

### WebSocket Issues

If WebSocket connections fail:
1. Ensure `NEXT_PUBLIC_WS_URL` uses `wss://` for HTTPS
2. Check API server supports WebSocket upgrades
3. Verify CORS settings allow your domain

## Custom Domain

1. Go to Project Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed
4. Update environment variables with new domain

## Related Guides

- [Docker Deployment](./docker.md)
- [Environment Variables](./environment.md)
- [Security Configuration](../architecture/security.md)
