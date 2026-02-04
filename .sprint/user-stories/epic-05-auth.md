# Epic 05: Web3 Auth Layer

**Goal**: Privy + Wagmi for authentication and on-chain agent registry.

---

## User Stories

### US-05-001: Privy Integration
**As a** user
**I want** to log in with social accounts or wallet
**So that** I don't need to manage passwords

**Acceptance Criteria**:
- [ ] Privy SDK configured
- [ ] Social login: Google, Twitter, Discord
- [ ] Wallet login: MetaMask, WalletConnect
- [ ] Session tokens managed securely

**Test Cases**:
```typescript
it('authenticates with Google', async () => {
  const auth = new AuthClient({ privy: privyConfig });

  const user = await auth.loginWithSocial('google');

  expect(user.id).toBeDefined();
  expect(user.linkedAccounts).toContainEqual({ type: 'google' });
});
```

---

### US-05-002: Embedded Wallets
**As a** user
**I want** an automatic wallet created for me
**So that** I can use Web3 features without setup

**Acceptance Criteria**:
- [ ] Embedded wallet created on first login
- [ ] Wallet linked to user account
- [ ] Can export private key (with warnings)
- [ ] Can import existing wallet

**Test Cases**:
```typescript
it('creates embedded wallet for new user', async () => {
  const auth = new AuthClient({ privy: privyConfig });

  const user = await auth.loginWithSocial('google');

  expect(user.wallet).toBeDefined();
  expect(user.wallet.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
});
```

---

### US-05-003: Agent Registry Contract
**As a** platform admin
**I want** agents registered on-chain
**So that** there's accountability for agent actions

**Acceptance Criteria**:
- [ ] `AgentRegistry.sol` contract deployed
- [ ] `registerAgent(agentId, metadataUri)` function
- [ ] `getAgent(agentId)` returns owner, metadata, reputation
- [ ] Events emitted for registration and actions

**Test Cases**:
```typescript
// Using Hardhat
it('registers agent', async () => {
  const [owner] = await ethers.getSigners();
  const registry = await AgentRegistry.deploy();

  await registry.registerAgent('sauls_bizdev', 'ipfs://...');

  const agent = await registry.getAgent('sauls_bizdev');
  expect(agent.owner).toBe(owner.address);
});
```

---

### US-05-004: Action Recording
**As a** platform admin
**I want** significant agent actions recorded on-chain
**So that** there's an audit trail

**Acceptance Criteria**:
- [ ] `recordAction(agentId, actionHash)` function
- [ ] Action hash = keccak256(timestamp, action, target)
- [ ] Gas-efficient batch recording
- [ ] Query actions by agent

**Test Cases**:
```typescript
it('records action hash', async () => {
  const actionHash = ethers.keccak256(
    ethers.toUtf8Bytes('2026-02-02|browser.navigate|example.com')
  );

  await registry.recordAction('sauls_bizdev', actionHash);

  const actions = await registry.getActions('sauls_bizdev');
  expect(actions).toContain(actionHash);
});
```

---

### US-05-005: Wagmi Integration
**As a** developer
**I want** React hooks for contract interaction
**So that** the dashboard can show on-chain data

**Acceptance Criteria**:
- [ ] `useAgentRegistry()` hook
- [ ] `useAgentInfo(agentId)` returns agent data
- [ ] `useRegisterAgent()` mutation hook
- [ ] Optimistic updates

**Test Cases**:
```typescript
// React Testing Library
it('displays agent info', async () => {
  render(<AgentInfo agentId="sauls_bizdev" />);

  await waitFor(() => {
    expect(screen.getByText('sauls_bizdev')).toBeInTheDocument();
    expect(screen.getByText(/reputation/i)).toBeInTheDocument();
  });
});
```

---

### US-05-006: Auth Middleware
**As a** developer
**I want** API routes protected by auth
**So that** only authorized users access agents

**Acceptance Criteria**:
- [ ] `requireAuth` middleware validates Privy token
- [ ] `requireOwner(agentId)` checks agent ownership
- [ ] Unauthorized requests return 401
- [ ] Token refresh handled automatically

**Test Cases**:
```typescript
it('blocks unauthorized access', async () => {
  const response = await request(app)
    .get('/api/agents/sauls_bizdev')
    .set('Authorization', 'Bearer invalid-token');

  expect(response.status).toBe(401);
});

it('allows owner access', async () => {
  const response = await request(app)
    .get('/api/agents/sauls_bizdev')
    .set('Authorization', `Bearer ${validToken}`);

  expect(response.status).toBe(200);
});
```

---

## Dependencies

- Epic 01 (Foundation)

## Estimated Effort

| Story | Points | Notes |
|-------|--------|-------|
| US-05-001 | 5 | Privy SDK setup |
| US-05-002 | 3 | Embedded wallets |
| US-05-003 | 8 | Solidity contract |
| US-05-004 | 5 | Action recording |
| US-05-005 | 5 | Wagmi hooks |
| US-05-006 | 3 | Middleware |
| **Total** | **29** | |

---

## Sprint Assignment

**Sprint 07**: US-05-001, US-05-002, US-05-006
**Sprint 08**: US-05-003, US-05-004, US-05-005
