# US-07-003: DOM Extraction

**Story**: As an agent, I want to extract structured content from pages, so that I can understand and process web content for LLM consumption.

**Sprint**: 05 - Sandbox Environment
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created/Modified
- `/packages/browser/src/types.ts` - Added extraction types
- `/packages/browser/src/session.ts` - Added extraction methods
- `/packages/browser/tests/extraction.test.ts` - 41 comprehensive tests

### Acceptance Criteria Met
- [x] `session.extractText(options?)` extracts visible text
- [x] Text extraction respects maxLength option
- [x] Text excludes HTML tags, scripts, and styles
- [x] `session.extractLinks()` extracts all links with text/href
- [x] Links identify internal vs external
- [x] Links resolve relative URLs to absolute
- [x] `session.extractForms()` extracts forms with fields
- [x] Forms include action, method, and field details
- [x] Fields include name, type, value, required, selector
- [x] `session.extractStructure(options?)` extracts DOM tree
- [x] Structure respects maxDepth option
- [x] `session.elementExists(selector)` checks element presence
- [x] `session.getElementText(selector)` gets element text
- [x] `session.getElementAttribute(selector, attr)` gets attribute
- [x] `session.countElements(selector)` counts matching elements
- [x] All methods throw for destroyed sessions
- [x] All methods throw when no page loaded

---

## Implementation

### Extraction Methods

```typescript
export class BrowserSession {
  // Text extraction
  async extractText(options?: TextExtractionOptions): Promise<string>;

  // Link extraction
  async extractLinks(): Promise<ExtractedLink[]>;

  // Form extraction
  async extractForms(): Promise<ExtractedForm[]>;

  // DOM structure
  async extractStructure(options?: StructureExtractionOptions): Promise<DOMStructure>;

  // Element queries
  async elementExists(selector: string): Promise<boolean>;
  async getElementText(selector: string): Promise<string | null>;
  async getElementAttribute(selector: string, attr: string): Promise<string | null>;
  async countElements(selector: string): Promise<number>;
}
```

### Key Types

```typescript
interface ExtractedLink {
  text: string;
  href: string;
  isInternal: boolean;
}

interface ExtractedForm {
  id?: string;
  action: string;
  method: string;
  fields: ExtractedFormField[];
}

interface DOMStructure {
  tag: string;
  text?: string;
  attributes: Record<string, string>;
  children?: DOMStructure[];
}
```

---

## Test Results

```
✓ tests/extraction.test.ts (41 tests) 17ms
  ✓ extractText (7 tests)
  ✓ extractLinks (6 tests)
  ✓ extractForms (6 tests)
  ✓ extractStructure (8 tests)
  ✓ querySelector / elementExists (4 tests)
  ✓ getElementText (3 tests)
  ✓ getElementAttribute (4 tests)
  ✓ countElements (3 tests)
```

---

## TDD Workflow

1. **RED**: Wrote 41 failing tests defining extraction behavior
2. **GREEN**: Implemented all extraction methods
3. **REFACTOR**: Added checkPageLoaded() helper, consolidated error handling

---

## Notes

- Mock mode returns realistic sample data for testing
- Real Playwright integration would use page.evaluate() for extraction
- Structure extraction is useful for LLM understanding of page layout
- Element queries enable targeted content extraction
