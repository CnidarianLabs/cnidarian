# @cnidarian/auth

Web3 authentication and agent registry hooks for Cnidarian AI agents.

## Installation

```bash
npm install @cnidarian/auth
# or
pnpm add @cnidarian/auth
```

## Peer Dependencies

```bash
npm install wagmi @tanstack/react-query react
```

## Usage

```typescript
import { useAgentRegistry, usePrivyAuth } from '@cnidarian/auth';

function App() {
  const { login, logout, user, isAuthenticated } = usePrivyAuth();
  const { agents, registerAgent, updateAgent } = useAgentRegistry();

  const handleRegister = async () => {
    await registerAgent({
      name: 'My Agent',
      model: 'gpt-4',
      capabilities: ['chat', 'code']
    });
  };

  return (
    <div>
      {isAuthenticated ? (
        <>
          <p>Welcome, {user.address}</p>
          <button onClick={handleRegister}>Register Agent</button>
          <button onClick={logout}>Logout</button>
        </>
      ) : (
        <button onClick={login}>Connect Wallet</button>
      )}
    </div>
  );
}
```

## Features

- **Privy Integration**: Email, wallet, and social login
- **Wagmi Hooks**: React hooks for Web3 interactions
- **Agent Registry**: On-chain agent accountability
- **Wallet Connect**: Multi-wallet support

## Hooks

- `usePrivyAuth()` - Authentication state and methods
- `useAgentRegistry()` - Agent registration and management
- `useWallet()` - Wallet connection status

## Configuration

```typescript
import { PrivyProvider } from '@cnidarian/auth';

<PrivyProvider
  appId={process.env.PRIVY_APP_ID}
  config={{
    loginMethods: ['email', 'wallet'],
    appearance: {
      theme: 'dark'
    }
  }}
>
  <App />
</PrivyProvider>
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
