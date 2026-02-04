# Memory & Context Hardening Plan for SAULS_BIZDEV

## Executive Summary

Your OpenClaw setup needs three key improvements:
1. **Memory System** - Enable vector search + session indexing for persistent context
2. **System Prompts** - Connect your existing agent profiles and frameworks to OpenClaw
3. **MCP Servers** - Add planning/memory tools for enhanced capabilities

---

## Part 1: OpenClaw Built-in Memory Configuration

OpenClaw has a powerful memory system that just needs to be enabled:

### 1.1 Memory File Structure (Already Supported)

```
/home/saul/Desktop/Saul_Lovemans_Bizdev/
├── MEMORY.md              # Curated long-term memory (loaded in private DMs only)
├── memory/
│   └── YYYY-MM-DD.md      # Daily logs (today + yesterday loaded automatically)
```

### 1.2 Configuration to Add

Add to `~/.openclaw/openclaw.json`:

```json5
{
  "agents": {
    "defaults": {
      "workspace": "/home/saul/Desktop/Saul_Lovemans_Bizdev",
      "model": {
        "primary": "ollama/qwen2.5:72b"
      },
      "compaction": {
        "mode": "safeguard",
        "reserveTokens": 16384,
        "keepRecentTokens": 20000,
        "memoryFlush": {
          "enabled": true,
          "softThresholdTokens": 4000,
          "systemPrompt": "Session nearing compaction. Store durable memories now.",
          "prompt": "Write any lasting notes to memory/YYYY-MM-DD.md or MEMORY.md; reply with NO_REPLY if nothing to store."
        }
      },
      "memorySearch": {
        "enabled": true,
        "provider": "local",
        "model": "hf:ggml-org/embeddinggemma-300M-GGUF/embeddinggemma-300M-Q8_0.gguf",
        "fallback": "none",
        "extraPaths": [
          "agents",
          "frameworks",
          ".sauls_Bizdevs_desk"
        ],
        "query": {
          "hybrid": {
            "enabled": true,
            "vectorWeight": 0.7,
            "textWeight": 0.3
          }
        },
        "experimental": {
          "sessionMemory": true
        },
        "sources": ["memory", "sessions"],
        "cache": {
          "enabled": true,
          "maxEntries": 50000
        }
      }
    }
  }
}
```

### 1.3 What This Enables

| Feature | Benefit |
|---------|---------|
| Memory files | Persistent notes survive restarts |
| Pre-compaction flush | Auto-saves important info before context compaction |
| Vector search | Semantic search over all memory + agents + frameworks |
| Session indexing | Search past conversations |
| Hybrid search | Finds both "similar meaning" AND exact matches |
| Local embeddings | No API costs, runs on your GPU |

---

## Part 2: System Prompt Integration

Your repository already has excellent system prompts. Connect them to OpenClaw:

### 2.1 Bootstrap Files (Auto-loaded)

OpenClaw automatically injects these files at session start:
- `AGENTS.md` ✅ (workspace instructions)
- `SOUL.md` ✅ (operational philosophy)
- `IDENTITY.md` ✅ (self-definition)
- `BOOTSTRAP.md` ✅ (first-run guide)
- `USER.md` ✅ (principal info)
- `TOOLS.md` ✅ (local tool notes)
- `HEARTBEAT.md` ✅ (periodic checks)

These are already in your workspace and will be loaded automatically!

### 2.2 Additional System Prompts

Create a combined system prompt that references your frameworks:

```bash
# Create a unified SYSTEM.md that references all components
cat > /home/saul/Desktop/Saul_Lovemans_Bizdev/SYSTEM.md << 'EOF'
# SAULS_BIZDEV System Context

## Core Identity
Read and internalize: SOUL.md, IDENTITY.md, MANIFESTO.md, ETHICS.md

## Decision Frameworks
When making decisions, apply:
- **Priority**: frameworks/priority-scoring.md (PURE Score)
- **Risk**: frameworks/risk-matrix.md (Probability × Impact × Velocity)
- **Escalation**: frameworks/escalation-protocol.md (L0-L4 levels)
- **Workflow**: frameworks/workflow-management.md (INTAKE→ARCHIVE)

## Specialist Agents
You can delegate to specialists. See agents/ directory:
- 01-ORDEN: File organization
- 02-HERALD: Calendar/email
- 03-ECHO: Social media
- 04-NEXUS: Community management
- 05-FORGE: Project management
- 06-ORACLE: Analytics
- 07-SENTINEL: Risk monitoring
- 08-AEGIS: Security
- 09-AXIOM: First principles thinking
- 10-MUSE: Design/creative
- 11-VECTOR: Growth
- 12-ARCHITECT: Engineering

## Memory Protocol
- Daily notes: `memory/YYYY-MM-DD.md`
- Long-term: `MEMORY.md`
- When told to remember something: WRITE IT DOWN
EOF
```

### 2.3 Configure Agent Identity

```bash
openclaw agents set-identity \
  --name "SAULS_BIZDEV" \
  --emoji "🦞" \
  --theme "conductor"
```

---

## Part 3: MCP Servers for Enhanced Capabilities

### 3.1 Recommended MCP Servers

| Server | Stars | Purpose | Install |
|--------|-------|---------|---------|
| **memory-bank-mcp** | 851⭐ | Structured project memory | `npx -y @anthropic/memory-bank-mcp` |
| **MemoryMesh** | 330⭐ | Knowledge graph persistence | `npx -y memorymesh-mcp` |
| **agent-pm** | 29⭐ | Planning & execution | `npx -y agent-pm-mcp` |
| **mcp-think-tank** | 56⭐ | Enhanced reasoning | `npx -y mcp-think-tank` |

### 3.2 Install Memory Bank MCP (Recommended)

```bash
# Install globally
npm install -g @anthropic/memory-bank-mcp

# Add to OpenClaw
openclaw mcp add memory-bank --command "npx -y @anthropic/memory-bank-mcp" --args "--workspace /home/saul/Desktop/Saul_Lovemans_Bizdev/.sauls_Bizdevs_desk"
```

### 3.3 Install MemoryMesh (Knowledge Graph)

```bash
# Clone and build
cd /home/saul
git clone https://github.com/CheMiguel23/MemoryMesh.git
cd MemoryMesh
npm install && npm run build

# Add to OpenClaw
openclaw mcp add memorymesh --command "node" --args "/home/saul/MemoryMesh/dist/index.js"
```

---

## Part 4: Implementation Steps

### Phase 1: Enable Built-in Memory (Do First)

```bash
# 1. Create memory directory
mkdir -p /home/saul/Desktop/Saul_Lovemans_Bizdev/memory

# 2. Create initial MEMORY.md
cat > /home/saul/Desktop/Saul_Lovemans_Bizdev/MEMORY.md << 'EOF'
# Long-term Memory

## About Saul
- Principal/founder
- Prefers options with reasoning, not open questions
- Values efficiency and directness

## System Notes
- Model: Ollama qwen2.5:72b (local)
- Channels: Discord (@SaulsBizDev), Telegram (@SaulsBizDevBot)
- Workspace: /home/saul/Desktop/Saul_Lovemans_Bizdev

## Preferences
- (Add as learned)

## Important Decisions
- (Record key decisions here)
EOF

# 3. Create today's memory log
today=$(date +%Y-%m-%d)
cat > /home/saul/Desktop/Saul_Lovemans_Bizdev/memory/${today}.md << EOF
# Daily Log: ${today}

## Session Notes
- Initial memory system setup

## Tasks
- (Track daily work here)

## Learnings
- (Capture insights)
EOF
```

### Phase 2: Update OpenClaw Config

```bash
# Apply the memory configuration
# (I will do this for you)
```

### Phase 3: Test Memory System

```bash
# Restart gateway
systemctl --user restart openclaw-gateway.service

# Test vector search
openclaw memory search "priority scoring framework"

# Verify memory tools are available
openclaw tools list | grep memory
```

### Phase 4: Add MCP Servers (Optional Enhancement)

```bash
# Install memory-bank-mcp
npm install -g @anthropic/memory-bank-mcp

# Add to OpenClaw
openclaw mcp add memory-bank
```

---

## Part 5: Verification Checklist

After implementation, verify:

- [ ] Memory directory exists with today's log
- [ ] MEMORY.md contains curated notes
- [ ] Vector search returns results from agents/ and frameworks/
- [ ] Bot responds with context from previous conversations
- [ ] Pre-compaction flush saves important info
- [ ] Session history is searchable

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER (Saul)                              │
└─────────────────────────┬───────────────────────────────────────┘
                          │
            ┌─────────────▼─────────────┐
            │   Discord / Telegram      │
            └─────────────┬─────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                    OpenClaw Gateway                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                 Memory System                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐ │  │
│  │  │ MEMORY.md   │ │ memory/*.md │ │ Session Transcripts │ │  │
│  │  │ (curated)   │ │ (daily)     │ │ (indexed)           │ │  │
│  │  └──────┬──────┘ └──────┬──────┘ └──────────┬──────────┘ │  │
│  │         └───────────────┼───────────────────┘            │  │
│  │                         ▼                                 │  │
│  │              ┌──────────────────────┐                    │  │
│  │              │   Vector Search      │                    │  │
│  │              │   (Local Embeddings) │                    │  │
│  │              └──────────────────────┘                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              System Prompts (Auto-loaded)                │  │
│  │  AGENTS.md | SOUL.md | IDENTITY.md | ETHICS.md           │  │
│  │  MANIFESTO.md | USER.md | TOOLS.md | HEARTBEAT.md        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Agent (qwen2.5:72b)                   │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │           Specialist Agents (via delegation)       │  │  │
│  │  │  ORDEN | HERALD | ECHO | NEXUS | FORGE | ORACLE    │  │  │
│  │  │  SENTINEL | AEGIS | AXIOM | MUSE | VECTOR | ARCH   │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              MCP Servers (Optional)                      │  │
│  │  memory-bank-mcp | MemoryMesh | agent-pm | think-tank   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                          │
            ┌─────────────▼─────────────┐
            │      Ollama (Local)       │
            │   qwen2.5:72b (48GB GPU)  │
            └───────────────────────────┘
```

---

## Next Steps

1. **Approve this plan** - I'll implement Phase 1 & 2 immediately
2. **Test the bot** - Send messages and verify memory persists
3. **Iterate** - Add MCP servers as needed for enhanced capabilities

Would you like me to implement this plan now?
