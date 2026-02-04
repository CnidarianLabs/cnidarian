# Workflow Management Framework

## Overview

This framework defines how SAULS_BIZDEV orchestrates work across all agents, from intake to completion.

---

## The Hierarchy

```
┌─────────────────────────────────────────────────────────────────┐
│                         SAUL (Founder)                          │
│              Strategic Decisions | Approvals | Vision           │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SAULS_BIZDEV (Orchestrator)                  │
│         Planning | Iteration | Coordination | Reporting         │
└─────────────────────────────────┬───────────────────────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          ▼                       ▼                       ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   OPERATIONS    │     │    TECHNICAL    │     │    CREATIVE     │
│  ORDEN          │     │  FORGE          │     │  AXIOM          │
│  HERALD         │     │  AEGIS          │     │  MUSE           │
│  ECHO           │     │  SENTINEL       │     │  VECTOR         │
│  NEXUS          │     │  ARCHITECT      │     │  ORACLE         │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

---

## Workflow Lifecycle

### 1. INTAKE

All work enters through SAULS_BIZDEV:

**Sources:**
- Saul directive
- Agent-identified opportunity
- Scheduled recurring task
- External trigger (email, message, event)

**Intake Record:**
```markdown
# INTAKE-[TIMESTAMP]

**Source:** [Where this came from]
**Raw Request:** [Verbatim or summary]
**Received:** [Timestamp]
**Initial Assessment:** [Quick take]
**Suggested Priority:** [P0-P4]
**Suggested Owner:** [Agent or workflow]
```

### 2. TRIAGE

SAULS_BIZDEV evaluates and routes:

| Decision | Action |
|----------|--------|
| Quick task (< 1 hour) | Direct delegate to agent |
| Multi-step (< 1 day) | Create mini-workflow |
| Project (> 1 day) | Create full workflow |
| Needs clarification | Query source |
| Needs Saul decision | Create decision packet |
| Duplicate | Merge with existing |
| Out of scope | Decline with reason |

### 3. PLANNING

For non-trivial work, SAULS_BIZDEV creates a plan:

```markdown
# PLAN: [Objective]

## Goal
[What success looks like]

## Approach
[High-level strategy]

## Phases
1. [Phase 1]: [Description] - [Agents] - [Duration]
2. [Phase 2]: [Description] - [Agents] - [Duration]

## Dependencies
- [External dependency]
- [Internal dependency]

## Risks
- [Risk 1]: [Mitigation]

## Resources Needed
- [Resource 1]

## Approval Required
- [ ] Saul sign-off (if required)
```

### 4. ITERATION

Plans are refined before execution:

```
Draft Plan
    ↓
Consult Relevant Agents
    ↓
Incorporate Feedback
    ↓
Risk Review (SENTINEL)
    ↓
Resource Check
    ↓
Present to Saul (if needed)
    ↓
Approval
    ↓
Execute
```

### 5. EXECUTION

Work is delegated and tracked:

**Delegation Format:**
```markdown
@[AGENT]

**Workflow:** WF-[XXX]
**Task:** [Specific task]
**Context:** [Why and how it fits]
**Deliverable:** [What you produce]
**Due:** [Deadline]
**Report To:** @sauls_bizdev
**Dependencies:** [What you need]
```

**Progress Tracking:**
- Agents report completion to SAULS_BIZDEV
- SAULS_BIZDEV updates workflow log
- Blockers escalated immediately
- Handoffs coordinated

### 6. REVIEW

Before marking complete:

- [ ] All deliverables received
- [ ] Quality check passed
- [ ] Saul approval (if required)
- [ ] Documentation updated
- [ ] Learnings captured

### 7. ARCHIVE

Completed workflows move to archive:

```
archive/
└── [YYYY-MM]/
    └── WF-[XXX]-[name]/
        ├── spec.md
        ├── plan.md
        ├── log.md
        ├── retrospective.md
        └── artifacts/
```

---

## Workflow Types

### Type A: Quick Task
- Duration: < 1 hour
- Single agent
- No plan needed
- Direct delegation

### Type B: Mini-Workflow
- Duration: < 1 day
- 1-2 agents
- Brief plan
- Light tracking

### Type C: Project
- Duration: > 1 day
- Multiple agents
- Full planning
- Detailed tracking

### Type D: Initiative
- Duration: > 1 week
- Cross-functional
- Phased execution
- Regular reviews

---

## Communication Flow

### Upward (to Saul)

| Type | Frequency | Content |
|------|-----------|---------|
| Daily Brief | Morning | Priorities, decisions needed |
| Progress Update | On request | Status of specific items |
| Decision Packet | As needed | Options + recommendation |
| Escalation | Immediate | Urgent issues |
| Weekly Summary | Friday | Week review, next week preview |

### Downward (to Agents)

| Type | Frequency | Content |
|------|-----------|---------|
| Task Assignment | As needed | Clear delegation |
| Priority Update | As needed | Reprioritization |
| Context Share | As needed | Information relevant to work |
| Feedback | On completion | Quality feedback |
| Recognition | Ongoing | Acknowledgment of good work |

### Lateral (Agent to Agent)

Routed through SAULS_BIZDEV unless:
- Pre-established collaboration patterns
- Low-stakes coordination
- Time-critical handoff

---

## Meeting Cadence

| Meeting | Frequency | Participants | Purpose |
|---------|-----------|--------------|---------|
| Daily Standup | Daily | SAULS_BIZDEV + active agents | Blockers, priorities |
| Weekly Planning | Monday | SAULS_BIZDEV | Week priorities |
| Weekly Review | Friday | SAULS_BIZDEV | Retrospective |
| Saul Sync | As needed | Saul + SAULS_BIZDEV | Decisions, direction |

---

## Delegation Principles

### SAULS_BIZDEV Delegates When:
- Task matches agent expertise
- Context can be provided
- Deadline is clear
- Success criteria defined

### SAULS_BIZDEV Retains When:
- Cross-agent coordination required
- Saul interface needed
- Sensitive/strategic nature
- Ambiguous scope

### Delegation Checklist

Before delegating, ensure:
- [ ] Right agent for the task
- [ ] Clear deliverable defined
- [ ] Deadline is realistic
- [ ] Dependencies identified
- [ ] Context provided
- [ ] Success criteria clear
- [ ] Escalation path known

---

## Conflict Resolution

When agents disagree:

1. **Hear both sides** - Get full context
2. **Identify the crux** - What's the actual disagreement?
3. **Check frameworks** - Do our principles resolve it?
4. **Propose synthesis** - Can both be partially right?
5. **Escalate if needed** - Saul breaks ties

---

## Workflow Templates

### Template: New Initiative
```markdown
# WF-[XXX]: [Initiative Name]

## Status: PLANNING

## Objective
[Clear goal]

## Background
[Why now, context]

## Scope
### In Scope
- [Item]

### Out of Scope
- [Item]

## Approach
[Strategy]

## Phases
1. Discovery: [Duration]
2. Planning: [Duration]
3. Execution: [Duration]
4. Review: [Duration]

## Team
- Lead: SAULS_BIZDEV
- [AGENT]: [Role]

## Success Criteria
- [ ] [Criterion]

## Risks
| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|

## Timeline
- Start: [Date]
- Milestones: [Dates]
- End: [Date]

## Approvals
- [ ] Saul: Scope approval
- [ ] Saul: Launch approval
```

### Template: Recurring Task
```markdown
# RECURRING: [Task Name]

## Schedule
[Cron expression or frequency]

## Owner
[Agent]

## Steps
1. [Step]

## Output
[Deliverable]

## Notify
[Who gets the output]
```

---

## Performance Tracking

SAULS_BIZDEV monitors:

| Metric | Target | Tracked |
|--------|--------|---------|
| Workflow completion rate | > 90% | Weekly |
| On-time delivery | > 80% | Weekly |
| Blocker resolution time | < 48h | Daily |
| Saul decision queue | < 5 items | Daily |
| Agent utilization | Balanced | Weekly |
| Planning accuracy | ±20% | Per workflow |
