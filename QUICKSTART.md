# Quick Start Guide

## Prerequisites

- Node.js >= 22 (you have v22.21.1)
- Git
- Optional: Docker

---

## Step 1: Install OpenClaw

```bash
curl -fsSL https://openclaw.bot/install.sh | bash -s -- --install-method git
```

This will:
- Clone the OpenClaw repository
- Install dependencies
- Set up the CLI

---

## Step 2: Initial Setup

```bash
# Run the onboarding wizard
openclaw onboard --install-daemon

# Configure channels (Discord, Telegram, WhatsApp, etc.)
openclaw channels login

# Verify installation
openclaw doctor
```

---

## Step 3: Start Gateway

```bash
# Start the gateway (runs in background after onboard)
openclaw gateway status

# View logs
openclaw logs --follow
```

**Dashboard:** http://127.0.0.1:18789/

---

## Step 4: Connect Channels

### Discord
```bash
openclaw channels discord login
```

### Telegram
```bash
openclaw channels telegram login
```

### WhatsApp
```bash
openclaw channels whatsapp login
# Scan QR code
```

---

## Step 5: Configure Agents

The agent framework is in `/home/saul/Desktop/Saul_Lovemans_Bizdev/agents/`.

Each agent has:
- `README.md` - Identity, capabilities, protocols
- Configuration files (to be added per agent needs)

---

## Step 6: Test

```bash
# Send test message
openclaw message send --target [YOUR_NUMBER] --message "Hello from OpenClaw"

# Check status
openclaw status --deep
```

---

## Directory Structure Created

```
Saul_Lovemans_Bizdev/
├── README.md              # Framework overview
├── ETHICS.md              # Moral framework
├── MANIFESTO.md           # First principles
├── QUICKSTART.md          # This file
├── agents/                # 12 agent identities
│   ├── 01-orden/          # Desk organization
│   ├── 02-herald/         # Appointments/email
│   ├── 03-echo/           # Social media
│   ├── 04-nexus/          # Discord/Telegram
│   ├── 05-forge/          # Project management
│   ├── 06-oracle/         # C-suite reporting
│   ├── 07-sentinel/       # Risk analysis
│   ├── 08-aegis/          # Security auditing
│   ├── 09-axiom/          # First principles
│   ├── 10-muse/           # Design/copy
│   ├── 11-vector/         # Growth engineering
│   └── 12-architect/      # Software engineering
├── frameworks/            # Shared protocols
│   ├── escalation-protocol.md
│   ├── priority-scoring.md
│   └── risk-matrix.md
├── channels/              # Channel configs
└── logs/                  # Audit trails

.sauls_Bizdevs_desk/
├── inbox/                 # Incoming work
├── outbox/                # Completed work
├── projects/              # Active projects
├── reports/               # Generated reports
└── scratch/               # Temp files
```

---

## Key Commands Reference

```bash
# Gateway
openclaw gateway status|start|stop|restart
openclaw logs --follow

# Agents
openclaw agents list
openclaw agents add [name]
openclaw agent --message "Hello"

# Channels
openclaw channels login
openclaw channels status

# Health
openclaw doctor
openclaw status --deep
openclaw health
```

---

## Next Steps

1. **Complete OpenClaw installation** - Run the install command above
2. **Connect your primary channels** - Discord, Telegram, or WhatsApp
3. **Review agent identities** - Customize as needed
4. **Set up first agent** - Start with ORDEN for organization
5. **Configure automation** - Add cron jobs for recurring tasks

---

## Support

- OpenClaw Docs: https://docs.openclaw.ai
- OpenClaw GitHub: https://github.com/openclaw/openclaw

---

## Safety Notes

Before running OpenClaw with broad access:

1. **Review tool permissions** - Check `tools.profile` setting
2. **Set authentication** - Gateway auth is required by default
3. **Limit channels initially** - Start with one channel
4. **Monitor logs** - Watch for unexpected behavior
5. **Review ETHICS.md** - Understand agent constraints
