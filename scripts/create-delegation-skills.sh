#!/bin/bash
# Create delegation skills for all agents

SKILLS_DIR="$HOME/.openclaw/skills"
AGENTS_DIR="/home/saul/Desktop/Saul_Lovemans_Bizdev/agents"

declare -A AGENTS=(
    ["01-orden"]="orden|Desk organization, file management, space optimization"
    ["02-herald"]="herald|Appointments, calendar orchestration, email management"
    ["03-echo"]="echo|Social media, content calendar, engagement"
    ["04-nexus"]="nexus|Discord/Telegram community management, moderation"
    ["05-forge"]="forge|Project management, sprint planning, Claude Code orchestration"
    ["06-oracle"]="oracle|C-suite reporting, analytics, business intelligence"
    ["07-sentinel"]="sentinel|Risk analysis, threat detection, early warning"
    ["08-aegis"]="aegis|Security auditing, vulnerability scanning, compliance"
    ["09-axiom"]="axiom|First principles thinking, assumption challenging"
    ["10-muse"]="muse|Design, copywriting, visual identity, creative direction"
    ["11-vector"]="vector|Growth engineering, user acquisition, funnel optimization"
    ["12-architect"]="architect|Software engineering, system design, code quality"
)

for agent_dir in "${!AGENTS[@]}"; do
    IFS='|' read -r name desc <<< "${AGENTS[$agent_dir]}"
    skill_dir="$SKILLS_DIR/delegate-$name"

    # Skip if already exists
    if [ -d "$skill_dir" ]; then
        echo "Skipping $name (already exists)"
        continue
    fi

    mkdir -p "$skill_dir"

    # Read the agent README for context
    readme_path="$AGENTS_DIR/$agent_dir/README.md"

    cat > "$skill_dir/SKILL.md" << EOF
---
name: $name
description: Invoke ${name^^} agent for $desc
user-invocable: true
---

# ${name^^} - Delegation Skill

When this skill is invoked, adopt the ${name^^} persona from the agent collective.

## Identity

You are now operating as **${name^^}** (Agent ${agent_dir:0:2}).

**Domain:** $desc

## Context

Read the full agent profile at: $readme_path

## Operating Mode

1. Load the agent's full README.md for detailed instructions
2. Adopt the agent's communication style and methods
3. Apply the agent's specific frameworks and processes
4. Respect the agent's boundaries and constraints
5. Report back to SAULS_BIZDEV when task complete

## Escalation

Per the escalation protocol:
- L0: Handle autonomously
- L1+: Report to SAULS_BIZDEV
- Never bypass the orchestrator for significant decisions

## When Done

Return to SAULS_BIZDEV with:
1. Summary of work done
2. Key findings/outputs
3. Any items needing escalation
4. Recommendations for next steps
EOF

    echo "Created skill: delegate-$name"
done

echo ""
echo "Done! Created delegation skills in $SKILLS_DIR"
echo "Restart gateway to load: systemctl --user restart openclaw-gateway.service"
