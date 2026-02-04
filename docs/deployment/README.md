# Deployment

Cnidarian can be deployed in several ways depending on your needs.

## Deployment Options

| Option | Best For |
|--------|----------|
| [Docker Compose](docker.md) | Development, self-hosted |
| [Vercel](vercel.md) | Dashboard and API |
| Manual | Custom infrastructure |

## Architecture in Production

```
┌─────────────────────────────────────────────────────────────┐
│                        Load Balancer                         │
│                      (nginx / Cloudflare)                    │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
         ┌─────────┐    ┌─────────┐    ┌─────────┐
         │   API   │    │   API   │    │   Web   │
         │ Replica │    │ Replica │    │  (Next) │
         └─────────┘    └─────────┘    └─────────┘
              │               │
              └───────┬───────┘
                      │
              ┌───────┴───────┐
              │               │
         ┌─────────┐    ┌─────────┐
         │PostgreSQL│    │  Redis  │
         │+ pgvector│    │(sessions)│
         └─────────┘    └─────────┘
```

## Requirements

### Hardware

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 2 cores | 4+ cores |
| RAM | 4 GB | 8+ GB |
| Storage | 20 GB SSD | 50+ GB SSD |

### Software

- Node.js 20+
- PostgreSQL 16 with pgvector
- Docker (optional but recommended)

## Environment Variables

See [Environment Variables](environment.md) for the complete list.

## Security Checklist

Before deploying to production:

- [ ] Set strong `JWT_SECRET` (32+ characters)
- [ ] Enable HTTPS
- [ ] Configure CORS for your domains
- [ ] Set up rate limiting
- [ ] Enable database encryption at rest
- [ ] Use read replicas for scaling
- [ ] Set up monitoring and alerting
- [ ] Configure backup strategy

## Scaling Considerations

### Horizontal Scaling

- API servers are stateless and can be scaled horizontally
- Use Redis for session storage in multi-instance deployments
- Configure sticky sessions for WebSocket connections

### Database Scaling

- Use connection pooling (PgBouncer)
- Consider read replicas for memory queries
- Partition large tables by agent_id

### Browser Sessions

- Browser sessions are resource-intensive
- Consider dedicated nodes for browser workloads
- Implement session limits per user
