# Epic 09: Sandbox Orchestration

**Goal**: Unified container management for browser + IDE sandboxes.

---

## User Stories

### US-09-001: Container Pool Management
**As a** platform admin
**I want** pre-warmed container pools
**So that** sandbox startup is fast

**Acceptance Criteria**:
- [ ] Pool maintains N warm containers per type
- [ ] Container allocated from pool on request
- [ ] Pool auto-replenishes when below threshold
- [ ] Configurable pool sizes

**Test Cases**:
```typescript
it('allocates from warm pool', async () => {
  const pool = new ContainerPool({ warmSize: 3 });
  await pool.initialize();

  const start = Date.now();
  const container = await pool.allocate('browser');
  const elapsed = Date.now() - start;

  expect(elapsed).toBeLessThan(100); // Warm container is fast
});

it('replenishes pool after allocation', async () => {
  const pool = new ContainerPool({ warmSize: 3 });
  await pool.initialize();

  await pool.allocate('browser');
  await new Promise(r => setTimeout(r, 1000));

  expect(pool.getWarmCount('browser')).toBe(3);
});
```

---

### US-09-002: Container Lifecycle
**As a** developer
**I want** managed container lifecycle
**So that** containers are created, monitored, and cleaned up properly

**Acceptance Criteria**:
- [ ] `create(type, config)` spawns container
- [ ] Health checks detect unhealthy containers
- [ ] Unhealthy containers auto-replaced
- [ ] `destroy(containerId)` cleans up completely
- [ ] Graceful shutdown drains pool

**Test Cases**:
```typescript
it('detects unhealthy container', async () => {
  const pool = new ContainerPool();
  const container = await pool.allocate('browser');

  // Simulate container death
  await docker.containers.get(container.id).kill();

  await pool.runHealthChecks();

  expect(pool.isHealthy(container.id)).toBe(false);
});

it('replaces unhealthy container', async () => {
  const pool = new ContainerPool({ warmSize: 1 });
  const container = await pool.allocate('browser');

  await docker.containers.get(container.id).kill();
  await pool.runHealthChecks();

  expect(pool.getWarmCount('browser')).toBe(1);
});
```

---

### US-09-003: Resource Quotas
**As a** platform admin
**I want** per-agent resource quotas
**So that** no agent monopolizes resources

**Acceptance Criteria**:
- [ ] Max concurrent containers per agent
- [ ] CPU/memory limits per container
- [ ] Disk quota per workspace
- [ ] Quota exceeded returns clear error

**Test Cases**:
```typescript
it('enforces concurrent container limit', async () => {
  const pool = new ContainerPool({
    quotas: { maxContainersPerAgent: 2 },
  });

  await pool.allocate('browser', { agentId: 'test' });
  await pool.allocate('ide', { agentId: 'test' });

  await expect(pool.allocate('browser', { agentId: 'test' }))
    .rejects.toThrow('Quota exceeded');
});
```

---

### US-09-004: Logging and Monitoring
**As a** platform admin
**I want** centralized sandbox logs
**So that** I can debug issues

**Acceptance Criteria**:
- [ ] Container stdout/stderr captured
- [ ] Logs tagged with container/agent ID
- [ ] Log rotation to prevent disk fill
- [ ] Metrics exposed (container count, CPU, memory)

**Test Cases**:
```typescript
it('captures container logs', async () => {
  const container = await pool.allocate('browser', { agentId: 'test' });

  // Trigger some action
  await container.execute('echo "test log"');

  const logs = await pool.getLogs(container.id);
  expect(logs).toContain('test log');
});

it('exposes metrics', async () => {
  const metrics = await pool.getMetrics();

  expect(metrics).toMatchObject({
    browserContainers: expect.any(Number),
    ideContainers: expect.any(Number),
    totalCpu: expect.any(Number),
    totalMemory: expect.any(Number),
  });
});
```

---

### US-09-005: State Checkpointing
**As an** agent
**I want** sandbox state saved with conversation
**So that** I can resume where I left off

**Acceptance Criteria**:
- [ ] Browser cookies/localStorage saved to checkpoint
- [ ] IDE workspace changes saved to checkpoint
- [ ] Restore sandbox state from checkpoint
- [ ] Checkpoint includes screenshot/state description

**Test Cases**:
```typescript
it('saves and restores browser state', async () => {
  const browser = await pool.allocate('browser', { agentId: 'test' });
  await browser.navigate('https://example.com');
  await browser.execute(() => localStorage.setItem('key', 'value'));

  const checkpoint = await pool.checkpoint(browser.id);
  await pool.destroy(browser.id);

  const restored = await pool.restore('browser', checkpoint);
  const value = await restored.execute(() => localStorage.getItem('key'));

  expect(value).toBe('value');
});
```

---

### US-09-006: Docker Compose Setup
**As a** developer
**I want** one-command sandbox deployment
**So that** I can run the full stack locally

**Acceptance Criteria**:
- [ ] `docker-compose.sandbox.yml` defines all services
- [ ] Single command starts everything
- [ ] Volumes for persistent data
- [ ] Network isolation between sandboxes

**Test Cases**:
```bash
# Start all sandboxes
docker compose -f docker-compose.sandbox.yml up -d

# Verify services
docker compose -f docker-compose.sandbox.yml ps

# Expected output:
# sandbox-pool      Up
# sandbox-browser-1 Up
# sandbox-browser-2 Up
# sandbox-ide-1     Up
```

---

## Dependencies

- Epic 01 (Foundation)
- Epic 07 (Browser)
- Epic 08 (IDE)

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-09-001 | 5 | Pool management |
| US-09-002 | 5 | Lifecycle management |
| US-09-003 | 3 | Quota enforcement |
| US-09-004 | 5 | Logging/monitoring |
| US-09-005 | 8 | State checkpointing |
| US-09-006 | 3 | Docker Compose |
| **Total** | **29** | |

---

## Sprint Assignment

**Sprint 06**: US-09-001, US-09-002, US-09-006
**Sprint 07**: US-09-003, US-09-004, US-09-005
