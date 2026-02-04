# US-07-004: User Interactions

**Story**: As an agent, I want to interact with page elements, so that I can fill forms, click buttons, and perform actions.

**Sprint**: 05 - Sandbox Environment
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created/Modified
- `/packages/browser/src/types.ts` - Added SelectOptions, WaitForSelectorOptions
- `/packages/browser/src/session.ts` - Added interaction methods
- `/packages/browser/tests/interactions.test.ts` - 46 comprehensive tests

### Acceptance Criteria Met
- [x] `session.click(selector, options?)` clicks element
- [x] `session.type(selector, text, options?)` types into input
- [x] `session.select(selector, value, options?)` selects dropdown option
- [x] `session.fill(selector, value)` fills input (clears first)
- [x] `session.check(selector)` checks checkbox
- [x] `session.uncheck(selector)` unchecks checkbox
- [x] `session.hover(selector)` hovers over element
- [x] `session.focus(selector)` focuses element
- [x] `session.scroll(direction, amount)` scrolls page
- [x] `session.scrollTo(position)` scrolls to top/bottom
- [x] `session.scrollToElement(selector)` scrolls to element
- [x] `session.press(key)` presses keyboard key
- [x] `session.waitForSelector(selector, options?)` waits for element
- [x] All methods return ActionResult with success/elementFound
- [x] All methods throw for destroyed sessions
- [x] All methods throw when no page loaded

---

## Implementation

### Interaction Methods

```typescript
export class BrowserSession {
  // Mouse actions
  async click(selector: string, options?: ClickOptions): Promise<ActionResult>;
  async hover(selector: string): Promise<ActionResult>;

  // Form interactions
  async type(selector: string, text: string, options?: TypeOptions): Promise<ActionResult>;
  async fill(selector: string, value: string): Promise<ActionResult>;
  async select(selector: string, value: string, options?: SelectOptions): Promise<ActionResult>;
  async check(selector: string): Promise<ActionResult>;
  async uncheck(selector: string): Promise<ActionResult>;
  async focus(selector: string): Promise<ActionResult>;

  // Navigation/scrolling
  async scroll(direction: 'up' | 'down' | 'left' | 'right', amount: number): Promise<ActionResult>;
  async scrollTo(position: 'top' | 'bottom'): Promise<ActionResult>;
  async scrollToElement(selector: string): Promise<ActionResult>;

  // Keyboard
  async press(key: string): Promise<ActionResult>;

  // Waiting
  async waitForSelector(selector: string, options?: WaitForSelectorOptions): Promise<ActionResult>;
}

interface ActionResult {
  success: boolean;
  elementFound: boolean;
  error?: string;
}
```

---

## Test Results

```
✓ tests/interactions.test.ts (46 tests) 17ms
  ✓ click (7 tests)
  ✓ type (6 tests)
  ✓ select (5 tests)
  ✓ fill (3 tests)
  ✓ check (3 tests)
  ✓ uncheck (2 tests)
  ✓ hover (3 tests)
  ✓ focus (2 tests)
  ✓ scroll (8 tests)
  ✓ press (4 tests)
  ✓ waitForSelector (3 tests)
```

---

## Browser Package Summary

With US-07-004 complete, the browser package now has **144 tests** covering:
- Session management (28 tests)
- Navigation and screenshots (29 tests)
- DOM extraction (41 tests)
- User interactions (46 tests)

---

## TDD Workflow

1. **RED**: Wrote 46 failing tests defining interaction behavior
2. **GREEN**: Implemented all interaction methods
3. **REFACTOR**: Expanded elementExists() to include more common selectors

---

## Notes

- Mock mode simulates all interactions without Playwright
- All methods check for destroyed session and loaded page
- ActionResult provides consistent response format
- Ready for real Playwright integration when needed
