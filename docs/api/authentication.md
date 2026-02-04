# Authentication

## JWT Authentication

Include the token in the Authorization header:

```http
Authorization: Bearer <token>
```

## Obtaining Tokens

### Via Privy (Web)

```typescript
import { usePrivy } from '@privy-io/react-auth';

const { getAccessToken } = usePrivy();
const token = await getAccessToken();
```

### Via API Key

For server-to-server communication:

```http
X-API-Key: <api_key>
```

## Token Expiry

Tokens expire after 1 hour. Refresh using Privy's refresh mechanism.

## Permissions

| Role | Permissions |
|------|-------------|
| `admin` | Full access |
| `user` | Own agents only |
| `readonly` | Read-only access |
