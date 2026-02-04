# Risk Assessment Matrix

## Overview

A unified framework for identifying, assessing, and managing risks across all agent domains.

---

## Risk Categories

### 1. Strategic Risk
Threats to business direction and competitive position.
- Market changes
- Competitive dynamics
- Technology shifts
- Partnership failures

### 2. Operational Risk
Threats to day-to-day operations.
- System failures
- Process breakdowns
- Resource constraints
- Supply chain issues

### 3. Financial Risk
Threats to financial health.
- Cash flow
- Revenue concentration
- Cost overruns
- Fraud

### 4. Security Risk
Threats to digital assets and data.
- Breaches
- Vulnerabilities
- Access control
- Data loss

### 5. Reputational Risk
Threats to brand and trust.
- PR crises
- Quality failures
- Ethical concerns
- Social media incidents

### 6. Compliance Risk
Threats from regulatory/legal exposure.
- Regulatory changes
- Contract violations
- Legal disputes
- Data privacy

### 7. Personnel Risk
Threats from human factors.
- Key person dependency
- Burnout
- Skill gaps
- Conflicts

---

## Assessment Dimensions

### Probability Scale

| Level | Probability | Definition |
|-------|-------------|------------|
| 5 | > 80% | Almost certain to occur |
| 4 | 60-80% | Likely to occur |
| 3 | 40-60% | Possible |
| 2 | 20-40% | Unlikely but possible |
| 1 | < 20% | Rare |

### Impact Scale

| Level | Impact | Definition |
|-------|--------|------------|
| 5 | Catastrophic | Business-ending |
| 4 | Severe | Major damage, recovery difficult |
| 3 | Significant | Substantial damage, recoverable |
| 2 | Moderate | Manageable with effort |
| 1 | Minor | Inconvenience only |

### Velocity Scale
How fast does this risk escalate?

| Level | Velocity | Definition |
|-------|----------|------------|
| 5 | Instant | No warning |
| 4 | Hours | Very rapid |
| 3 | Days | Some lead time |
| 2 | Weeks | Gradual |
| 1 | Months | Slow developing |

---

## Risk Score Calculation

```
Risk Score = Probability × Impact × Velocity Factor

Velocity Factor:
- 5: ×1.5
- 4: ×1.3
- 3: ×1.1
- 2: ×1.0
- 1: ×0.9
```

### Risk Priority Matrix

```
                    IMPACT
         1    2    3    4    5
    5 │  5   10   15   20   25
    4 │  4    8   12   16   20
P 3 │  3    6    9   12   15
    2 │  2    4    6    8   10
    1 │  1    2    3    4    5

Score ranges (before velocity):
- 20-25: CRITICAL (Red)
- 12-19: HIGH (Orange)
- 6-11: MEDIUM (Yellow)
- 1-5: LOW (Green)
```

---

## Risk Register Template

```markdown
| ID | Risk | Category | P | I | V | Score | Status | Owner | Mitigation | Review |
|----|------|----------|---|---|---|-------|--------|-------|------------|--------|
| R-001 | Description | Category | 1-5 | 1-5 | 1-5 | Calc | Open/Watch/Mitigated | Agent | Actions | Date |
```

---

## Response Strategies

### Accept
- Low impact, low probability
- Cost of mitigation exceeds benefit
- Document and monitor

### Avoid
- Change plans to eliminate risk entirely
- Choose different approach
- Don't engage in risky activity

### Mitigate
- Reduce probability (prevention)
- Reduce impact (protection)
- Reduce velocity (early warning)

### Transfer
- Insurance
- Contractual protections
- Partner agreements
- Outsourcing

### Contingency
- Plan for if risk materializes
- Backup procedures
- Recovery plans

---

## Monitoring Cadence

| Risk Level | Review Frequency | Owner |
|------------|------------------|-------|
| Critical | Daily | Principal + SENTINEL |
| High | Weekly | SENTINEL |
| Medium | Monthly | SENTINEL |
| Low | Quarterly | SENTINEL |

---

## Risk Indicators

Early warning signs to monitor:

### Security
- Unusual login patterns
- Failed authentication spikes
- New vulnerability advisories
- Access pattern anomalies

### Operational
- Deployment failures
- Error rate increases
- Performance degradation
- Backlog growth

### Financial
- Revenue decline trend
- Cost overruns
- Late payments
- Pipeline shrinkage

### Reputational
- Sentiment shift negative
- Engagement decline
- Complaint volume
- Media mentions

---

## Escalation Triggers

Automatically escalate to principal when:
- Any risk moves to CRITICAL
- Multiple HIGH risks in same category
- Risk score increases by > 5 in one week
- New risk with velocity = 5
- Mitigation plan fails
