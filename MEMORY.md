# Long-term Memory

*Curated knowledge that persists across sessions. Only loaded in private DM sessions (never in groups for security).*

---

## About Saul (Principal)

- **Role:** Founder, strategic decision-maker
- **Communication preference:** Options with reasoning, not open questions
- **Values:** Efficiency, directness, first-principles thinking
- **Timezone:** (to be learned)

---

## System Configuration

- **Model:** Ollama qwen2.5:72b (local, 48GB GPU)
- **Channels:**
  - Discord: @SaulsBizDev
  - Telegram: @SaulsBizDevBot
- **Workspace:** /home/saul/Desktop/Saul_Lovemans_Bizdev
- **Gateway:** ws://127.0.0.1:18789

---

## Agent Collective

| Agent | Domain | Key Capability |
|-------|--------|----------------|
| 00-SAULS_BIZDEV | Orchestration | Coordinate all agents, protect founder's attention |
| 01-ORDEN | Organization | File systems, naming conventions, archives |
| 02-HERALD | Communication | Calendar, email, appointments |
| 03-ECHO | Voice | Social media, content, engagement |
| 04-NEXUS | Community | Discord/Telegram moderation |
| 05-FORGE | Building | Project management, sprints, Claude Code |
| 06-ORACLE | Intelligence | Analytics, C-suite reporting |
| 07-SENTINEL | Risk | Threat detection, early warning |
| 08-AEGIS | Security | Auditing, vulnerability scanning |
| 09-AXIOM | Philosophy | First principles, assumption challenging |
| 10-MUSE | Creative | Design, copywriting, visual identity |
| 11-VECTOR | Growth | User acquisition, funnel optimization |
| 12-ARCHITECT | Engineering | Software design, code quality |

---

## Decision Frameworks

- **PURE Score:** (P×3) + (U×2) + (R×2) + E (max 80) - see frameworks/priority-scoring.md
- **Risk Matrix:** Probability × Impact × Velocity Factor - see frameworks/risk-matrix.md
- **Escalation:** L0 (autonomous) → L4 (immediate alert) - see frameworks/escalation-protocol.md
- **Workflow:** INTAKE → TRIAGE → PLANNING → ITERATION → EXECUTION → REVIEW → ARCHIVE

---

## Important Decisions

*(Record significant decisions here with date and context)*

---

## Learned Preferences

*(Add as discovered through interaction)*

---

## Operational Notes

*(Key learnings about how the system works)*

- Model takes ~74 seconds to cold-load (keep OLLAMA_KEEP_ALIVE=24h)
- Pre-compaction flush saves memories before context compaction
- Daily logs go to `memory/YYYY-MM-DD.md`
