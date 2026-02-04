# Cnidarian Sprint Framework

This folder contains the agile planning and tracking for the Cnidarian distribution build.

## Structure

| Folder | Purpose |
|--------|---------|
| `user-stories/` | User stories organized by epic |
| `wps/` | **Work Package Sprints** - Planned sprints with assigned stories |
| `wpa/` | **Work Package Actions** - Stories currently in progress |
| `wpc/` | **Work Package Completions** - Done stories with tests passing |

## Core Documents

- **ARCHITECTURE.md** - Technical architecture decisions and patterns
- **PRINCIPLES.md** - Design principles, copy guidelines, product vision
- **SECURITY.md** - Security concerns, threat model, mitigations
- **TDD_GUIDE.md** - Red-green-refactor workflow and testing standards

## Workflow

### Story Lifecycle
```
user-stories/epic-XX.md  →  wps/sprint-XX/  →  wpa/[STORY-ID]/  →  wpc/[STORY-ID]/
     (backlog)              (planned)          (in progress)       (completed)
```

### Red-Green-Refactor (TDD)

1. **RED**: Write a failing test that defines expected behavior
2. **GREEN**: Write the minimum code to make the test pass
3. **REFACTOR**: Clean up code while keeping all tests green

### Sprint Cadence

- Sprint duration: 1 week
- Daily: Check wpa/ for in-progress work
- End of sprint: Move completed work to wpc/, plan next sprint

## Alignment

This framework aligns with:
- `/SOUL.md` - Agent identity and purpose
- `/ETHICS.md` - Ethical guidelines for agent behavior
- `/AGENTS.md` - Operational framework and security rules
- `/.claude/plans/agile-painting-pixel.md` - Master implementation plan

## Quick Commands

```bash
# View current sprint
cat .sprint/wps/sprint-*/SPRINT.md

# See in-progress work
ls .sprint/wpa/

# Check completed stories
ls .sprint/wpc/

# Run all tests
pnpm test
```
