# Docker Deployment

## Quick Start

```bash
docker-compose up -d
```

## Services

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg16
    
  api:
    build: .
    ports:
      - "3001:3001"
      
  web:
    build: ./apps/web
    ports:
      - "3000:3000"
```

## Profiles

```bash
# Core services only
docker-compose up -d

# With app servers
docker-compose --profile app up -d

# With sandbox services
docker-compose --profile sandbox up -d

# With monitoring
docker-compose --profile observability up -d
```

## Environment Variables

Set in `.env` or pass via Docker:

```bash
docker-compose --env-file .env.production up -d
```
