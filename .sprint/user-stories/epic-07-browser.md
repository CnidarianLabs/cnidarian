# Epic 07: Virtual Browser

**Goal**: Sandboxed Playwright browser for autonomous web interaction.

---

## User Stories

### US-07-001: Browser Session Management
**As an** agent
**I want** isolated browser sessions
**So that** my browsing doesn't affect other agents

**Acceptance Criteria**:
- [ ] `createSession(agentId)` spawns new browser context
- [ ] Sessions isolated (cookies, storage, history)
- [ ] `destroySession(sessionId)` cleans up completely
- [ ] Session timeout after inactivity

**Test Cases**:
```typescript
it('creates isolated session', async () => {
  const session1 = await browser.createSession('agent-1');
  const session2 = await browser.createSession('agent-2');

  await session1.page.goto('https://example.com');
  await session1.page.evaluate(() => localStorage.setItem('test', '1'));

  const value = await session2.page.evaluate(() => localStorage.getItem('test'));
  expect(value).toBeNull(); // Isolated
});
```

---

### US-07-002: Navigation and Screenshots
**As an** agent
**I want** to navigate URLs and capture screenshots
**So that** I can see web content

**Acceptance Criteria**:
- [ ] `navigate(url)` goes to URL, waits for load
- [ ] `screenshot()` returns PNG buffer
- [ ] `screenshot({ fullPage: true })` captures entire page
- [ ] Navigation timeout configurable

**Test Cases**:
```typescript
it('navigates and screenshots', async () => {
  const session = await browser.createSession('test');
  await session.navigate('https://example.com');

  const screenshot = await session.screenshot();
  expect(screenshot).toBeInstanceOf(Buffer);
  expect(screenshot.length).toBeGreaterThan(1000);
});
```

---

### US-07-003: DOM Extraction
**As an** agent
**I want** to extract text and structure from pages
**So that** I can understand content without screenshots

**Acceptance Criteria**:
- [ ] `extractText()` returns visible text
- [ ] `extractStructure()` returns simplified DOM tree
- [ ] `extractLinks()` returns all links with text
- [ ] `extractForms()` returns form fields

**Test Cases**:
```typescript
it('extracts page text', async () => {
  const session = await browser.createSession('test');
  await session.navigate('https://example.com');

  const text = await session.extractText();
  expect(text).toContain('Example Domain');
});

it('extracts links', async () => {
  const session = await browser.createSession('test');
  await session.navigate('https://example.com');

  const links = await session.extractLinks();
  expect(links).toContainEqual({ text: 'More information...', href: expect.any(String) });
});
```

---

### US-07-004: User Interactions
**As an** agent
**I want** to interact with pages (click, type, scroll)
**So that** I can fill forms and navigate

**Acceptance Criteria**:
- [ ] `click(selector)` clicks element
- [ ] `type(selector, text)` types into input
- [ ] `select(selector, value)` selects dropdown option
- [ ] `scroll(direction, amount)` scrolls page
- [ ] Interactions wait for element visibility

**Test Cases**:
```typescript
it('fills and submits form', async () => {
  const session = await browser.createSession('test');
  await session.navigate('https://httpbin.org/forms/post');

  await session.type('input[name="custname"]', 'Test User');
  await session.click('button[type="submit"]');

  const text = await session.extractText();
  expect(text).toContain('Test User');
});
```

---

### US-07-005: Docker Container
**As a** platform admin
**I want** browser running in isolated container
**So that** agents can't escape sandbox

**Acceptance Criteria**:
- [ ] `docker/browser/Dockerfile` builds successfully
- [ ] Container has no privileged capabilities
- [ ] Network limited to allowlist
- [ ] Resource limits enforced (CPU, memory)
- [ ] Container auto-restarts on crash

**Test Cases**:
```bash
# Build container
docker build -t cnidarian/browser docker/browser/

# Run with limits
docker run --rm \
  --security-opt no-new-privileges \
  --cap-drop ALL \
  --memory 2g \
  --cpus 1 \
  cnidarian/browser

# Verify no escape
docker exec <container> cat /etc/passwd  # Should fail
```

---

### US-07-006: Network Allowlist
**As a** security admin
**I want** browser limited to approved domains
**So that** agents can't access malicious sites

**Acceptance Criteria**:
- [ ] Allowlist configured in environment
- [ ] Requests to non-allowed domains blocked
- [ ] Blocked requests logged
- [ ] Allowlist can be updated without restart

**Test Cases**:
```typescript
it('blocks non-allowed domain', async () => {
  const session = await browser.createSession('test', {
    allowedDomains: ['example.com'],
  });

  await expect(session.navigate('https://evil.com'))
    .rejects.toThrow('Domain not in allowlist');
});
```

---

### US-07-007: Orchestrator Integration
**As an** orchestrator
**I want** browser as a tool node
**So that** agents can browse during conversations

**Acceptance Criteria**:
- [ ] `browserTool` registered in tool registry
- [ ] Tool accepts actions: navigate, screenshot, extract, interact
- [ ] Results (screenshots, text) returned to state
- [ ] Sessions cleaned up after conversation ends

**Test Cases**:
```typescript
it('uses browser tool in graph', async () => {
  const graph = createBaseGraph({
    tools: [browserTool],
  });

  const result = await graph.invoke({
    message: 'Go to example.com and tell me what you see',
  });

  expect(result.toolResults).toContainEqual({
    tool: 'browser',
    action: 'navigate',
    url: 'https://example.com',
  });
});
```

---

## Dependencies

- Epic 01 (Foundation)
- Epic 03 (Orchestrator) for US-07-007

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-07-001 | 5 | Session management |
| US-07-002 | 3 | Basic Playwright |
| US-07-003 | 5 | DOM extraction logic |
| US-07-004 | 3 | Standard Playwright |
| US-07-005 | 5 | Container security |
| US-07-006 | 3 | Network filtering |
| US-07-007 | 5 | Integration |
| **Total** | **29** | |

---

## Sprint Assignment

**Sprint 05**: US-07-001, US-07-002, US-07-003, US-07-004
**Sprint 06**: US-07-005, US-07-006, US-07-007
