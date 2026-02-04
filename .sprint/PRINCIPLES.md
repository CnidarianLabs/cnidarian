# Cnidarian Design Principles

This document guides design decisions, copy/content, and overall product direction.

---

## Product Vision

> **Cnidarian**: AI tooling that flows naturally, adapts to any environment, and connects everything.

Like its namesake, Cnidarian is:
- **Fluid** - Adapts to user skill level (beginner to expert)
- **Connected** - Tentacles reach everywhere (chat, browser, IDE, chain)
- **Transparent** - You can see what it's doing and why
- **Resilient** - Recovers gracefully from failures

---

## Target Users

### Persona 1: The Newcomer
**"I want AI to help me without learning a framework"**
- Needs: Simple commands, helpful defaults, guided setup
- Friction: Configuration files, terminal commands, jargon
- Solution: Sensible defaults, natural language commands, visual feedback

### Persona 2: The Developer
**"I want power without fighting the tool"**
- Needs: Extensibility, debugging, custom workflows
- Friction: Black boxes, inflexible APIs, poor docs
- Solution: Hook system, verbose logging, TypeScript types

### Persona 3: The Business Owner
**"I want agents that work for my business"**
- Needs: Reliability, security, accountability
- Friction: Unpredictable behavior, data leaks, no audit trail
- Solution: On-chain registry, action logging, human-in-the-loop

---

## Design Principles

### 1. Progressive Disclosure
Show simple by default, reveal complexity on demand.

**Do**: Hide advanced options behind "Advanced" sections
**Don't**: Overwhelm with all options upfront

### 2. Fail Gracefully
When something breaks, help the user recover.

**Do**: "Browser timed out. Retrying with cached page..."
**Don't**: "Error: ETIMEDOUT"

### 3. Be Transparent
Users should understand what the agent is doing.

**Do**: Stream thought process, show tool calls
**Don't**: Black box that just outputs results

### 4. Respect Boundaries
Security and privacy are non-negotiable.

**Do**: Ask before accessing sensitive data
**Don't**: Silently read credentials or send data externally

### 5. Optimize for Recovery
Every action should be reversible or recoverable.

**Do**: Checkpoint state, use trash instead of delete
**Don't**: Destructive operations without confirmation

---

## Copy Guidelines

### Tone
- **Conversational** but not cutesy
- **Confident** but not arrogant
- **Helpful** but not patronizing

### Language
- Use active voice: "Cnidarian creates..." not "A container is created..."
- Avoid jargon when possible: "memory" not "vector store"
- Be specific: "3 files changed" not "changes made"

### Error Messages
**Pattern**: What happened + Why + What to do next

```
Bad:  "Connection refused"
Good: "Couldn't connect to Ollama. Is it running? Try: ollama serve"
```

### Success Messages
Keep them brief. Users want to move on.

```
Bad:  "Congratulations! Your agent has been successfully created and is now ready to use!"
Good: "Agent created. Try: cnidarian chat"
```

---

## UI/UX Principles

### CLI First
The CLI is the primary interface. Design for terminal users.

- Support both interactive and scriptable modes
- Use colors sparingly (respect NO_COLOR)
- Stream output for long operations

### Web Secondary
Dashboard for monitoring, not primary interaction.

- Read-heavy (logs, metrics, history)
- Minimal write operations
- Mobile-responsive

### Chat Native
Agents live in chat. Design for that context.

- Short responses by default
- Support for rich media (images, code blocks)
- Natural conversation flow

---

## Accessibility

- CLI: Screen reader compatible, keyboard navigable
- Web: WCAG 2.1 AA compliance
- Docs: Clear structure, alt text, code examples

---

## Ethical Alignment

This product aligns with the ethical framework in `/ETHICS.md`:

1. **Transparency**: Users know what agents are doing
2. **Control**: Users can stop, pause, or modify agent behavior
3. **Privacy**: Data stays where users expect it
4. **Accountability**: On-chain registry for agent identity
5. **Safety**: Sandboxed execution, human-in-the-loop for sensitive ops

---

## Anti-Patterns to Avoid

| Don't | Do Instead |
|-------|------------|
| Magic that "just works" without explanation | Show the steps |
| Requiring cloud accounts for basic features | Local-first, cloud-optional |
| Breaking changes without migration path | Semantic versioning, deprecation warnings |
| One-size-fits-all defaults | Detect user skill level, adapt |
| Vendor lock-in | Open standards, exportable data |

---

## Naming Conventions

### Packages
- Lowercase, hyphenated: `@cnidarian/memory-service`

### Commands
- Verb-noun: `cnidarian create-agent`, `cnidarian run-browser`

### Config Keys
- camelCase: `memorySearch`, `sandboxTimeout`

### Environment Variables
- SCREAMING_SNAKE: `CNIDARIAN_DB_URL`, `CNIDARIAN_OLLAMA_HOST`

---

## Documentation Standards

Every package needs:
1. **README.md**: Quick start, basic usage
2. **API.md**: Full API reference (generated from types)
3. **EXAMPLES.md**: Real-world usage patterns

Every feature needs:
1. Explanation of what it does
2. Code example
3. Common gotchas
