# Sprint 09: Browser Integration with Orchestrator

**Duration**: Week 9
**Goal**: Make browser package usable as an orchestrator tool

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 18 |
| Completed | 18 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### Browser Tools (Gap 3)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-09-001 | Browser Tool Definitions | 5 | 44 | **DONE** |
| US-09-002 | Screenshot Analysis | 5 | 43 | **DONE** |
| US-09-003 | Header Management | 3 | 62 | **DONE** |
| US-09-004 | Browser Dashboard Viewer | 5 | 35 | **DONE** |
| **Subtotal** | | **18** | **184** | |

---

## Definition of Done

### US-09-001: Browser Tool Definitions
- [x] `browser_navigate` tool registered in ToolRegistry
- [x] `browser_screenshot` tool returns base64 image
- [x] `browser_click` tool clicks element by selector
- [x] `browser_type` tool types text into input
- [x] `browser_extract` tool extracts text/HTML
- [x] Orchestrator can call browser tools
- [x] Tests written and passing (44 tests)

### US-09-002: Screenshot Analysis
- [x] Screenshot sent to vision model (GPT-4V, Claude 3)
- [x] Model describes what's on screen
- [x] Model identifies clickable elements
- [x] Model suggests next action
- [x] Configurable vision model provider (Mock, OpenAI, Anthropic)
- [x] Tests written and passing (43 tests)

### US-09-003: Header Management
- [x] Custom headers per browser session
- [x] User-Agent rotation (12+ agents, stealth mode)
- [x] Cookie injection from config
- [x] Auth header support (Bearer, Basic, Custom)
- [x] Proxy configuration
- [x] Tests written and passing (62 tests)

### US-09-004: Browser Dashboard Viewer
- [x] Live screenshot stream (configurable interval)
- [x] URL bar showing current page
- [x] Navigation history with back/forward
- [x] Action log (clicked, typed, navigated)
- [x] Manual control override (click, screenshot, extract)
- [x] Tests written and passing (35 API tests)

---

## Technical Architecture

### Browser Tools

```typescript
// packages/orchestrator/src/tools/browser.ts
import { BrowserSessionManager } from '@cnidarian/browser';

export const browserNavigateTool: ToolDefinition = {
  name: 'browser_navigate',
  description: 'Navigate to a URL in the browser',
  schema: z.object({
    url: z.string().url(),
    waitUntil: z.enum(['load', 'domcontentloaded', 'networkidle']).optional(),
  }),
  execute: async (args, context) => {
    const session = await context.browserManager.getOrCreateSession(context.agentId);
    await session.navigate(args.url, { waitUntil: args.waitUntil });
    const screenshot = await session.screenshot();
    return {
      success: true,
      url: args.url,
      screenshot: screenshot.toString('base64'),
    };
  },
};

export const browserScreenshotTool: ToolDefinition = {
  name: 'browser_screenshot',
  description: 'Take a screenshot of the current page',
  schema: z.object({
    fullPage: z.boolean().optional(),
  }),
  execute: async (args, context) => {
    const session = await context.browserManager.getSession(context.agentId);
    if (!session) throw new Error('No browser session');
    const screenshot = await session.screenshot({ fullPage: args.fullPage });
    return { screenshot: screenshot.toString('base64') };
  },
};

export const browserClickTool: ToolDefinition = {
  name: 'browser_click',
  description: 'Click an element on the page',
  schema: z.object({
    selector: z.string(),
    button: z.enum(['left', 'right', 'middle']).optional(),
  }),
  execute: async (args, context) => {
    const session = await context.browserManager.getSession(context.agentId);
    if (!session) throw new Error('No browser session');
    await session.click(args.selector, { button: args.button });
    return { success: true, selector: args.selector };
  },
};

export const browserTypeTool: ToolDefinition = {
  name: 'browser_type',
  description: 'Type text into an input field',
  schema: z.object({
    selector: z.string(),
    text: z.string(),
    delay: z.number().optional(),
  }),
  execute: async (args, context) => {
    const session = await context.browserManager.getSession(context.agentId);
    if (!session) throw new Error('No browser session');
    await session.fill(args.selector, args.text);
    return { success: true, selector: args.selector };
  },
};
```

### Vision Analysis

```typescript
// packages/orchestrator/src/tools/vision.ts
export const analyzeScreenshotTool: ToolDefinition = {
  name: 'analyze_screenshot',
  description: 'Analyze a screenshot using vision model',
  schema: z.object({
    screenshot: z.string(), // base64
    question: z.string().optional(),
  }),
  execute: async (args, context) => {
    const visionProvider = context.getVisionProvider();

    const prompt = args.question ||
      'Describe what you see on this page. List any interactive elements (buttons, links, inputs) and suggest what action to take next.';

    const response = await visionProvider.analyze({
      image: args.screenshot,
      prompt,
    });

    return { analysis: response.text };
  },
};
```

### Header Management

```typescript
// packages/browser/src/headers.ts
export interface HeaderConfig {
  userAgent?: string;
  cookies?: Cookie[];
  authHeader?: string;
  customHeaders?: Record<string, string>;
  proxy?: ProxyConfig;
}

export class HeaderManager {
  private userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36...',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36...',
    // ... more user agents
  ];

  getRandomUserAgent(): string {
    return this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
  }

  async applyHeaders(context: BrowserContext, config: HeaderConfig) {
    if (config.userAgent) {
      await context.setExtraHTTPHeaders({ 'User-Agent': config.userAgent });
    }
    if (config.cookies) {
      await context.addCookies(config.cookies);
    }
    if (config.authHeader) {
      await context.setExtraHTTPHeaders({ 'Authorization': config.authHeader });
    }
    if (config.customHeaders) {
      await context.setExtraHTTPHeaders(config.customHeaders);
    }
  }
}
```

### Dashboard Browser Viewer

```typescript
// apps/web/src/components/browser/BrowserViewer.tsx
interface BrowserViewerProps {
  agentId: string;
  sessionId: string;
}

export function BrowserViewer({ agentId, sessionId }: BrowserViewerProps) {
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [url, setUrl] = useState<string>('');
  const [history, setHistory] = useState<string[]>([]);
  const [actions, setActions] = useState<BrowserAction[]>([]);

  // WebSocket for live updates
  useEffect(() => {
    const ws = new WebSocket(`/ws/browser/${sessionId}`);
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'screenshot') setScreenshot(msg.data);
      if (msg.type === 'url') setUrl(msg.url);
      if (msg.type === 'action') setActions(prev => [...prev, msg.action]);
    };
    return () => ws.close();
  }, [sessionId]);

  return (
    <div className="browser-viewer">
      <UrlBar url={url} onNavigate={handleNavigate} />
      <ScreenshotDisplay src={screenshot} />
      <NavigationHistory history={history} />
      <ActionLog actions={actions} />
      <ManualControls onClick={handleClick} onType={handleType} />
    </div>
  );
}
```

---

## Dependencies

```bash
# Vision providers
pnpm --filter @cnidarian/orchestrator add openai @anthropic-ai/sdk

# Screenshot streaming
pnpm --filter @cnidarian/api add sharp  # Image processing
```

---

## References

- Existing browser package: `packages/browser/`
- Tech Debt: `.sprint/TECH_DEBT.md` (Gap 3)
- Tool Registry: `packages/orchestrator/src/tools/registry.ts`
- Playwright docs: https://playwright.dev/docs/api/class-page

---

## Blockers

- Vision model API keys required (OpenAI or Anthropic)
- Docker required for sandboxed browser execution

---

## Notes

- Start with mock mode for testing (no real browser)
- Add real Playwright execution after tools are solid
- Vision analysis is optional enhancement
- Dashboard viewer is nice-to-have for debugging
