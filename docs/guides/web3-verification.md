# Web3 Verification

Cnidarian supports on-chain agent verification via the AgentRegistry contract.

## Overview

The AgentRegistry contract allows:
- Registering agents on-chain
- Adding verification proofs (social accounts, domains)
- Querying agent reputation

## Contract Address

| Network | Address |
|---------|---------|
| Base Sepolia | `0x...` |
| Base Mainnet | TBD |

## Registering an Agent

```typescript
import { useRegisterAgent } from '@cnidarian/auth';

const { registerAgent } = useRegisterAgent();

await registerAgent('agent_123', 'ipfs://metadata...');
```

## Adding Verifications

```typescript
import { useAddVerification } from '@cnidarian/auth';

const { addVerification } = useAddVerification();

// Twitter verification
await addVerification('agent_123', 'twitter', 'proof-hash');
```

## Verification Types

| Type | Description |
|------|-------------|
| `twitter` | Twitter/X handle |
| `github` | GitHub username |
| `domain` | Website domain |
| `email` | Email address |

See the [Verification Checklist](/verify) in the dashboard.
