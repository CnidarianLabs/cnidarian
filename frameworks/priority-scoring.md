# Priority Scoring Framework

## Overview

A unified system for prioritizing work across all agents, ensuring alignment on what matters most.

---

## The PURE Score

Every task is scored on four dimensions:

### P - Principal Value (0-10)
How much does the principal (Saul) care about this?

| Score | Definition |
|-------|------------|
| 10 | Explicitly requested, strategic priority |
| 8 | Strongly aligns with stated goals |
| 6 | Supports known objectives |
| 4 | Nice to have, indirect value |
| 2 | Minor improvement |
| 0 | No clear principal value |

### U - Urgency (0-10)
How time-sensitive is this?

| Score | Definition |
|-------|------------|
| 10 | Deadline is today/imminent |
| 8 | This week, fixed deadline |
| 6 | This week, flexible |
| 4 | This month |
| 2 | This quarter |
| 0 | No time pressure |

### R - Risk (0-10)
What's the cost of NOT doing this?

| Score | Definition |
|-------|------------|
| 10 | Critical failure if ignored |
| 8 | Significant damage likely |
| 6 | Moderate negative impact |
| 4 | Minor inconvenience |
| 2 | Opportunity cost only |
| 0 | No negative consequence |

### E - Effort (Inverse, 0-10)
How easy is this to do? (Higher = easier)

| Score | Definition |
|-------|------------|
| 10 | < 15 minutes |
| 8 | < 1 hour |
| 6 | < 4 hours |
| 4 | < 1 day |
| 2 | < 1 week |
| 0 | > 1 week |

---

## Calculating Priority

```
PURE Score = (P × 3) + (U × 2) + (R × 2) + E
Maximum possible: 80
```

### Priority Tiers

| Score Range | Priority | Action |
|-------------|----------|--------|
| 60-80 | P0 - Critical | Do immediately |
| 45-59 | P1 - High | Do today |
| 30-44 | P2 - Medium | Do this week |
| 15-29 | P3 - Low | Do this month |
| 0-14 | P4 - Backlog | Do if time permits |

---

## Quick Estimation Guide

For fast prioritization when formal scoring is overkill:

### The 2-Minute Rule
If it takes less than 2 minutes, do it now.

### The Eisenhower Filter

|  | Urgent | Not Urgent |
|--|--------|------------|
| **Important** | Do First | Schedule |
| **Not Important** | Delegate | Eliminate |

### The Impact/Effort Matrix

```
          HIGH IMPACT
              │
    WINS      │    PROJECTS
   (Do these) │  (Plan these)
──────────────┼──────────────
    FILL-INS  │    TIME SINKS
  (Batch)     │   (Eliminate)
              │
          LOW IMPACT
LOW EFFORT ───┴─── HIGH EFFORT
```

---

## Cross-Agent Priority Conflicts

When multiple agents have competing priorities:

1. **Compare PURE scores** - Higher score wins
2. **Consider dependencies** - Blocking items get boost
3. **Check principal queue** - Explicitly requested items win
4. **Apply tie-breaker** - Risk > Urgency > Value

---

## Examples

### Example 1: Security Vulnerability
- P: 8 (Security is strategic)
- U: 10 (Active threat)
- R: 10 (Breach possible)
- E: 4 (Takes a day to fix)
- **Score: 24 + 20 + 20 + 4 = 68 (P0)**

### Example 2: Nice Blog Post Idea
- P: 4 (Nice but not critical)
- U: 2 (No deadline)
- R: 2 (Opportunity cost only)
- E: 6 (Few hours)
- **Score: 12 + 4 + 4 + 6 = 26 (P3)**

### Example 3: Principal Requested Report
- P: 10 (Explicitly requested)
- U: 6 (Due this week)
- R: 6 (Principal waiting)
- E: 8 (Quick to generate)
- **Score: 30 + 12 + 12 + 8 = 62 (P0)**

---

## Rebalancing

Weekly review to recalibrate:
- Are P0s actually getting done first?
- Are scores consistent across agents?
- Are we missing urgent items?
- Is backlog growing indefinitely?
