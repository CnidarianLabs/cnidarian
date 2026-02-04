# Security Model

Cnidarian implements multiple layers of security.

## Threat Model

### Trust Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│                    UNTRUSTED ZONE                            │
│  • User input (messages, files)                              │
│  • External APIs                                             │
│  • Channel webhooks                                          │
└─────────────────────────────────────────────────────────────┘
                              │
                     ┌────────┴────────┐
                     │   Input Validation │
                     │   Rate Limiting    │
                     │   Auth Check       │
                     └────────┬────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    TRUSTED ZONE                              │
│  • Orchestrator                                              │
│  • Memory store                                              │
│  • Internal APIs                                             │
└─────────────────────────────────────────────────────────────┘
                              │
                     ┌────────┴────────┐
                     │   Sandboxing     │
                     │   Allowlists     │
                     └────────┬────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    SANDBOX ZONE                              │
│  • Browser sessions (isolated contexts)                      │
│  • IDE workspaces (path restrictions)                        │
│  • Terminal commands (allowlisted)                           │
└─────────────────────────────────────────────────────────────┘
```

## Security Measures

### Authentication

- JWT tokens with short expiry (1 hour)
- Privy integration for social/wallet login
- API key rotation support

### Input Validation

- Zod schemas for all API inputs
- Content-type enforcement
- Request size limits

### Secrets Management

- AES-256-GCM encryption for stored secrets
- Values never logged
- Masked in API responses (last 4 chars only)

### Browser Sandbox

- Isolated browser contexts per session
- No shared cookies between sessions
- Network isolation possible via configuration
- Resource limits (CPU, memory, time)

### IDE Sandbox

- Path traversal protection
- Command allowlist for terminal
- No access to system directories
- Workspace isolation

## Security Checklist

### Development

- [ ] Never commit secrets to git
- [ ] Use `.env` for local development
- [ ] Run tests before committing

### Production

- [ ] Enable HTTPS everywhere
- [ ] Set secure cookie flags
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Set up monitoring/alerting
- [ ] Regular security audits

## Reporting Vulnerabilities

If you discover a security vulnerability, please email security@cnidarian.dev rather than opening a public issue.
