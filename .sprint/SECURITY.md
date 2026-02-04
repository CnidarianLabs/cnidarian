# Cnidarian Security Document

This document outlines security concerns, threat models, and mitigations for the Cnidarian platform.

---

## Threat Model

### Assets to Protect
1. **User Data**: Conversation history, memory content, credentials
2. **System Resources**: CPU, memory, disk, network
3. **External Services**: API keys, OAuth tokens, wallet keys
4. **Agent Identity**: Prevent impersonation or hijacking

### Threat Actors
1. **Malicious Users**: Attempting prompt injection, resource abuse
2. **Compromised Agents**: Agents that have been jailbroken
3. **External Attackers**: Network-based attacks on services
4. **Malicious Content**: Websites or files that exploit browser/IDE

---

## Security Layers

### Layer 1: Prompt Injection Defense

**Threats**:
- Direct instruction override ("ignore previous instructions")
- Persona hijacking ("you are now EVIL_AGENT")
- Indirect injection via web content

**Mitigations**:
- Identity anchoring in SOUL.md (immutable identity)
- Structured output parsing (don't execute arbitrary strings)
- Content sanitization before feeding to LLM
- Explicit rejection of override attempts (see AGENTS.md)

**Testing**: Red team suite in `/scripts/red-team-tests.sh`

### Layer 2: Sandbox Isolation

**Threats**:
- Container escape
- Resource exhaustion (fork bomb, disk fill)
- Network exfiltration

**Mitigations**:
- Docker with seccomp, AppArmor profiles
- Resource limits: CPU (1 core), memory (2GB), disk (1GB)
- Network allowlist (only approved domains)
- No privileged containers
- Read-only root filesystem

**Configuration**:
```yaml
# docker-compose.sandbox.yml
services:
  browser:
    security_opt:
      - no-new-privileges:true
      - seccomp:seccomp-profile.json
    cap_drop:
      - ALL
    read_only: true
    mem_limit: 2g
    cpus: 1
```

### Layer 3: Authentication & Authorization

**Threats**:
- Unauthorized API access
- Token theft
- Privilege escalation

**Mitigations**:
- Privy for session management (secure tokens)
- Wallet-based identity (cryptographic proof)
- Role-based access control (owner, viewer, none)
- Rate limiting per user/agent

**Implementation**:
```typescript
// packages/auth/src/middleware.ts
export const requireAuth = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const user = await privy.verifyAuthToken(token);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  req.user = user;
  next();
};
```

### Layer 4: Data Protection

**Threats**:
- Data leakage via logs
- Unencrypted storage
- Backup exposure

**Mitigations**:
- Secrets never logged (redaction middleware)
- Database encryption at rest (PostgreSQL)
- Encrypted backups
- MEMORY.md loaded only in main session (not shared contexts)

**Sensitive Data Handling**:
```typescript
// Never log these patterns
const REDACT_PATTERNS = [
  /api[_-]?key/i,
  /password/i,
  /token/i,
  /secret/i,
  /private[_-]?key/i,
];
```

### Layer 5: Network Security

**Threats**:
- Man-in-the-middle attacks
- Exposed services
- DNS rebinding

**Mitigations**:
- TLS everywhere (even local dev with mkcert)
- Services bind to loopback by default
- CORS restricted to known origins
- CSP headers on web dashboard

---

## Security-Sensitive Operations

### Requires Human Approval
- Sending emails or messages externally
- Financial transactions
- Deleting files (use trash, not rm)
- Accessing new domains in browser
- Installing packages in IDE

### Requires Explicit User Request
- Committing code to git
- Pushing to remote repositories
- Creating pull requests
- Modifying system configuration

### Always Blocked
- `rm -rf /` and variants
- Accessing `/etc/passwd`, `/etc/shadow`
- Network requests to known malicious domains
- Executing downloaded binaries

---

## Audit Trail

All sensitive operations are logged to:
1. **Local log**: `~/.cnidarian/audit.log`
2. **Database**: `audit_log` table
3. **On-chain**: Action hashes for accountability (optional)

**Log Format**:
```json
{
  "timestamp": "2026-02-02T12:00:00Z",
  "agent_id": "sauls_bizdev",
  "action": "browser.navigate",
  "target": "https://example.com",
  "result": "success",
  "user_approved": true
}
```

---

## Incident Response

### If Agent is Compromised
1. Immediately revoke agent's API keys
2. Clear session data: `rm -rf ~/.openclaw/agents/*/sessions/`
3. Review audit log for unauthorized actions
4. Rotate any exposed credentials
5. Report to security contact

### If Container Escapes
1. Stop all containers: `docker stop $(docker ps -q)`
2. Check host system for modifications
3. Review Docker logs: `docker logs <container>`
4. Rebuild containers from known-good images

---

## Security Testing

### Automated (CI)
- Dependency scanning (npm audit, Snyk)
- SAST (static analysis)
- Container image scanning
- Secret detection in commits

### Manual (Regular)
- Red team exercises (quarterly)
- Penetration testing (annually)
- Code review for security-sensitive changes

### Test Commands
```bash
# Run red team tests
./scripts/red-team-tests.sh

# Check dependencies
pnpm audit

# Scan containers
docker scan cnidarian/browser:latest
```

---

## Compliance Considerations

### Data Residency
- All data stored locally by default
- Cloud storage opt-in only
- Clear data export/delete capabilities

### Privacy
- No telemetry without consent
- Minimal data collection
- Right to deletion

### Accessibility
- Security features don't break accessibility
- Auth flows work with screen readers

---

## Security Contacts

- Security issues: security@[domain].com
- Vulnerability disclosure: See SECURITY.md in repo root
- Emergency: Direct contact with Saul (owner)

---

## Revision History

| Date | Change | Author |
|------|--------|--------|
| 2026-02-02 | Initial document | Claude Code |
