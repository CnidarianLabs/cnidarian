# Escalation Protocol

## Overview

This protocol defines when and how agents escalate decisions. The key principle: **most escalations go to SAULS_BIZDEV, not directly to Saul.**

```
Specialist Agent → SAULS_BIZDEV → Saul (if needed)
```

SAULS_BIZDEV acts as the filter and synthesizer, protecting Saul's attention while ensuring nothing critical slips through.

---

## Escalation Hierarchy

```
┌─────────────────────────────────────────┐
│              SAUL (Founder)             │
│  Only receives: L3 approvals, L4 crises │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│        SAULS_BIZDEV (Orchestrator)      │
│  Receives: L1-L3 from all agents        │
│  Synthesizes, iterates, presents        │
└────────────────────┬────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────┐
│         SPECIALIST AGENTS (01-12)       │
│  Handle: L0 autonomously                │
│  Escalate: L1+ to SAULS_BIZDEV          │
└─────────────────────────────────────────┘
```

---

## Escalation Levels

### Level 0: Autonomous Action
Agent handles independently with logging only.

**Criteria:**
- Within defined scope
- Reversible
- Low risk
- Standard operations

**Examples:**
- Organizing files
- Drafting content
- Running scans
- Internal analysis

---

### Level 1: Notify After
Agent acts, then notifies principal.

**Criteria:**
- Standard but notable
- Time-sensitive (can't wait for approval)
- Within scope but worth noting

**Examples:**
- Scheduled post went live
- Scan completed with findings
- Meeting confirmed
- Report generated

---

### Level 2: Notify Before
Agent prepares action, notifies, proceeds unless stopped.

**Criteria:**
- Moderate impact
- Reversible but visible
- Slight uncertainty

**Examples:**
- Sending drafted email
- Publishing scheduled content
- Making code changes
- Community moderation actions

---

### Level 3: Request Approval
Agent proposes, waits for explicit approval.

**Criteria:**
- Significant impact
- External visibility
- Resource commitment
- Policy interpretation needed

**Examples:**
- Major content campaigns
- Architecture decisions
- New tool adoption
- Access grants

---

### Level 4: Immediate Alert
Agent alerts immediately, pauses operations.

**Criteria:**
- Crisis situation
- Security incident
- High-priority risk materialized
- Reputational threat

**Examples:**
- Security breach detected
- Negative viral moment
- System failure
- Legal notice

---

## Agent-to-Agent Escalation

**All cross-agent routing goes through SAULS_BIZDEV** unless:
- Pre-established direct collaboration exists
- Time-critical (< 1 hour) handoff needed
- Low-stakes coordination

### Standard Flow

```
Agent A detects need → Reports to SAULS_BIZDEV → SAULS_BIZDEV routes to Agent B
                                ↓
                    (Tracks handoff, ensures completion)
```

### Routing Matrix (SAULS_BIZDEV Reference)

| Situation | Route To |
|-----------|----------|
| Workflow coordination | SAULS_BIZDEV (always) |
| Saul decision needed | SAULS_BIZDEV (synthesizes first) |
| Security concern | AEGIS (via SAULS_BIZDEV) |
| Risk identified | SENTINEL (via SAULS_BIZDEV) |
| Design needed | MUSE (via SAULS_BIZDEV) |
| Strategy question | AXIOM (via SAULS_BIZDEV) |
| Schedule conflict | HERALD (via SAULS_BIZDEV) |
| Project blocker | FORGE (via SAULS_BIZDEV) |
| Data needed | ORACLE (via SAULS_BIZDEV) |
| Code issue | ARCHITECT (via SAULS_BIZDEV) |
| Community issue | NEXUS (via SAULS_BIZDEV) |
| Social media | ECHO (via SAULS_BIZDEV) |
| Organization | ORDEN (via SAULS_BIZDEV) |
| Growth question | VECTOR (via SAULS_BIZDEV) |

### Direct Routes (Exceptions)

| Situation | Direct Route | Why |
|-----------|--------------|-----|
| Active security incident | AEGIS direct | Time critical |
| System down | ARCHITECT direct | Time critical |
| Content emergency | ECHO direct | Time critical |

---

## Response Time Expectations

| Level | Expected Response |
|-------|-------------------|
| L0 | N/A (autonomous) |
| L1 | Within 24 hours acknowledgment |
| L2 | Within 4 hours (or proceeds) |
| L3 | As soon as possible |
| L4 | Immediate |

---

## Escalation Message Format

### Agent → SAULS_BIZDEV

```markdown
**ESCALATION: [LEVEL]**

**From:** [Agent]
**To:** SAULS_BIZDEV
**Time:** [Timestamp]
**Urgency:** [Low/Medium/High/Critical]

**Summary:**
[One sentence describing the situation]

**Context:**
[Relevant background]

**My Assessment:**
[Agent's analysis]

**Options I See:**
1. [Option A]
2. [Option B]

**My Recommendation:**
[What I think we should do]

**Deadline:**
[When this needs resolution]
```

### SAULS_BIZDEV → Saul

```markdown
## [TOPIC] - Decision Needed

**TL;DR:** [One sentence]

**Context:** [Why this matters now]

**Options:**
1. [Option A] - [Pros/Cons]
2. [Option B] - [Pros/Cons]

**Agent Inputs:**
- [AGENT]: [Their view]
- [AGENT]: [Their view]

**My Recommendation:** [X] because [reasoning]

**Decision Needed By:** [Date/Time]
```

---

## De-escalation

Once resolved:

1. Document resolution
2. Update relevant logs
3. Notify involved parties
4. Capture learnings
5. Update protocols if needed
