# US-04-001: OpenClaw Bridge

**Story**: As a developer, I want incoming messages routed to orchestrator, so that all channels use the same processing.

**Sprint**: 04 - Gateway Integration
**Points**: 5
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/gateway/src/bridge.ts` - GatewayBridge class
- `/packages/gateway/src/types.ts` - Core gateway types
- `/packages/gateway/src/adapters/base.ts` - MockChannelProvider
- `/packages/gateway/tests/bridge.test.ts` - Bridge tests

### Acceptance Criteria Met
- [x] `createBridge(config)` connects channel providers to orchestrator
- [x] Messages from all channels normalized via IncomingMessage
- [x] Responses sent back to originating channel
- [x] Bridge handles reconnection gracefully (via provider abstraction)

---

## Bridge Implementation

```typescript
// packages/gateway/src/bridge.ts
export interface BridgeConfig {
  agentId: string;
  orchestrator: OrchestratorClient;
  memoryClient?: MemoryClient;
  systemPrompt?: string;
  sessionTimeoutMs?: number;
  maxRetries?: number;
  errorLogHandler?: ErrorLogHandler;
}

export class GatewayBridge extends EventEmitter<BridgeEvents> {
  private orchestrator: OrchestratorClient;
  private sessionManager: SessionManager;
  private providers: Map<string, ChannelProvider> = new Map();

  constructor(config: BridgeConfig) {
    super();
    this.orchestrator = config.orchestrator;
    this.sessionManager = new SessionManager({
      memoryClient: config.memoryClient,
      defaultAgentId: config.agentId,
      sessionTimeoutMs: config.sessionTimeoutMs,
    });
  }

  registerProvider(provider: ChannelProvider): void {
    this.providers.set(provider.channel, provider);
    provider.onMessage((msg) => this.handleMessage(msg));
  }

  async handleMessage(msg: IncomingMessage): Promise<OutgoingResponse> {
    this.emit('message', msg);

    const session = await this.sessionManager.getOrCreateSession(
      msg.channel,
      msg.userId,
      msg.username
    );

    // Add user message to session state
    this.sessionManager.addMessage(msg.channel, msg.userId, 'user', msg.text);

    // Invoke orchestrator
    const result = await withRetry(
      () => this.orchestrator.invoke({
        agentId: session.agentId,
        sessionId: session.id,
        messages: this.sessionManager.getState(msg.channel, msg.userId)?.messages ?? [],
        systemPrompt: this.systemPrompt,
      }),
      { maxRetries: this.maxRetries }
    );

    // Add assistant response to state
    this.sessionManager.addMessage(msg.channel, msg.userId, 'assistant', result.response);

    // Save checkpoint
    await this.sessionManager.saveCheckpoint(msg.channel, msg.userId);

    // Send response
    const response: OutgoingResponse = { replyTo: msg.id, text: result.response };
    const provider = this.providers.get(msg.channel);
    if (provider) {
      await provider.send(msg.userId, response);
    }

    return response;
  }
}

export function createBridge(config: BridgeConfig): GatewayBridge {
  return new GatewayBridge(config);
}
```

---

## Types

```typescript
// packages/gateway/src/types.ts
export interface IncomingMessage {
  id: string;
  channel: Channel;
  userId: string;
  username?: string;
  text: string;
  metadata?: Record<string, unknown>;
  timestamp: Date;
}

export interface OutgoingResponse {
  replyTo?: string;
  text: string;
  data?: Record<string, unknown>;
  isError?: boolean;
  metadata?: Record<string, unknown>;
}

export interface ChannelProvider {
  channel: Channel;
  onMessage(handler: (msg: IncomingMessage) => void): void;
  send(userId: string, response: OutgoingResponse): Promise<void>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
}

export interface OrchestratorClient {
  invoke(input: {
    agentId: string;
    sessionId: string;
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    systemPrompt?: string;
  }): Promise<{
    response?: string;
    error?: string;
    shouldEnd: boolean;
  }>;
}
```

---

## Test Results

```
✓ tests/bridge.test.ts (17 tests)
  ✓ creates bridge instance
  ✓ registers channel provider
  ✓ connects providers on start
  ✓ disconnects providers on stop
  ✓ invokes orchestrator with user message
  ✓ accumulates messages across calls
  ✓ sends response to channel
  ✓ handles orchestrator error
  ✓ retries on transient error
  ✓ emits message event
  ✓ emits response event
  ✓ emits session:start on new session
  ✓ emits error event on failure
  ✓ handles message from provider
  ✓ returns active sessions
  ✓ ends session when orchestrator returns shouldEnd
  ✓ routes messages to correct channel
```

---

## Notes

- EventEmitter pattern for extensibility
- Provider abstraction enables multi-channel support
- Session state managed per (channel, userId) pair
- Retry logic handles transient failures
- MockChannelProvider enables testing without real channels
