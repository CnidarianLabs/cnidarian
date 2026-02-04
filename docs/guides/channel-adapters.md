# Adding Channel Adapters

Create custom adapters to connect agents to new platforms.

## Adapter Interface

```typescript
interface ChannelAdapter {
  name: string;
  start(): Promise<void>;
  stop(): Promise<void>;
  setBridge(bridge: GatewayBridge): void;
  sendMessage(userId: string, message: OutgoingMessage): Promise<void>;
}
```

## Example: Slack Adapter

```typescript
import { WebClient } from '@slack/web-api';

class SlackAdapter implements ChannelAdapter {
  name = 'slack';
  private client: WebClient;
  private bridge?: GatewayBridge;
  
  constructor(token: string) {
    this.client = new WebClient(token);
  }
  
  setBridge(bridge: GatewayBridge) {
    this.bridge = bridge;
  }
  
  async start() {
    // Start listening for events
  }
  
  async stop() {
    // Cleanup
  }
  
  async sendMessage(channelId: string, message: OutgoingMessage) {
    await this.client.chat.postMessage({
      channel: channelId,
      text: message.content,
    });
  }
}
```

## Registration

```typescript
const bridge = new GatewayBridge(orchestrator);
const slack = new SlackAdapter(process.env.SLACK_TOKEN);
bridge.registerAdapter(slack);
await slack.start();
```
