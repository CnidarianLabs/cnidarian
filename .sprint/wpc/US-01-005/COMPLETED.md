# US-01-005: Migrate Existing Files

**Story**: As a developer, I want existing agent templates in `packages/core/templates/`, so that they're versioned with the code.

**Sprint**: 01 - Foundation
**Points**: 1
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/core/templates/AGENTS.md` - Agent framework template
- `/packages/core/templates/SOUL.md` - Identity configuration template
- `/packages/core/templates/ETHICS.md` - Ethical guidelines template
- `/packages/core/src/templates.ts` - Template loading utility

### Acceptance Criteria Met
- [x] `AGENTS.md`, `SOUL.md`, `ETHICS.md` copied (not moved) to templates
- [x] Template loading utility function
- [x] Original files remain in repo root (still used by OpenClaw)

---

## Template Loading API

```typescript
import { loadTemplate, getTemplatePath, AVAILABLE_TEMPLATES } from '@cnidarian/core';

// Load template content
const agentsContent = await loadTemplate('AGENTS.md');
// Returns: string content of template

// Get path to template
const soulPath = getTemplatePath('SOUL.md');
// Returns: absolute path to template file

// List available templates
console.log(AVAILABLE_TEMPLATES);
// ['AGENTS.md', 'SOUL.md', 'ETHICS.md']
```

---

## Test Coverage

```typescript
describe('templates', () => {
  it('loads AGENTS template', async () => {
    const content = await loadTemplate('AGENTS.md');
    expect(content).toContain('CRITICAL SECURITY RULES');
  });

  it('loads SOUL template', async () => {
    const content = await loadTemplate('SOUL.md');
    expect(content).toContain('Identity Configuration');
  });

  it('lists available templates', () => {
    expect(AVAILABLE_TEMPLATES).toContain('AGENTS.md');
  });
});
```

---

## Notes

- Templates are embedded in the package at build time
- Original root files preserved for OpenClaw compatibility
- Future templates can be added to `templates/` directory
