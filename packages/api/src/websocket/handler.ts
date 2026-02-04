import { WebSocket, WebSocketServer } from 'ws';
import type { Server } from 'http';
import type { IncomingMessage } from 'http';
import { randomUUID } from 'crypto';
import type { AgentStore, OrchestratorProvider, Agent } from '../types.js';

interface ClientMessage {
  type: 'message' | 'typing' | 'ping';
  content?: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
}

interface ServerMessage {
  type:
    | 'connected'
    | 'token'
    | 'tool_call'
    | 'tool_result'
    | 'done'
    | 'error'
    | 'pong'
    | 'typing_ack';
  content?: string;
  agentId?: string;
  sessionId?: string;
  toolName?: string;
  toolArgs?: object;
  toolResult?: unknown;
  error?: string;
  timestamp?: string;
  fullResponse?: string;
  tokensUsed?: {
    input: number;
    output: number;
  };
}

interface WebSocketClient {
  ws: WebSocket;
  agentId: string;
  sessionId: string;
  agent: Agent;
}

export interface WebSocketHandlerConfig {
  agentStore: AgentStore;
  orchestratorProvider: OrchestratorProvider;
  logger?: (message: string) => void;
}

export function createWebSocketHandler(server: Server, config: WebSocketHandlerConfig) {
  const { agentStore, orchestratorProvider, logger = console.log } = config;

  const wss = new WebSocketServer({ noServer: true });
  const clients = new Map<WebSocket, WebSocketClient>();

  // Handle upgrade requests
  server.on('upgrade', async (request: IncomingMessage, socket, head) => {
    const url = request.url || '';
    const match = url.match(/^\/ws\/agents\/([^\/]+)$/);

    if (!match) {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    const agentId = match[1];

    try {
      const agent = await agentStore.findById(agentId);

      if (!agent) {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, agent);
      });
    } catch (error) {
      logger(`WebSocket upgrade error: ${error}`);
      socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
      socket.destroy();
    }
  });

  // Handle new connections
  wss.on('connection', (ws: WebSocket, _request: IncomingMessage, agent: Agent) => {
    const sessionId = randomUUID();
    const client: WebSocketClient = {
      ws,
      agentId: agent.id,
      sessionId,
      agent,
    };

    clients.set(ws, client);
    logger(`WebSocket connected: agent=${agent.id}, session=${sessionId}`);

    // Send welcome message
    sendMessage(ws, {
      type: 'connected',
      agentId: agent.id,
      sessionId,
    });

    // Handle incoming messages
    ws.on('message', async (data) => {
      try {
        const message = parseMessage(data);

        if (!message) {
          sendMessage(ws, {
            type: 'error',
            error: 'Invalid message format',
          });
          return;
        }

        await handleClientMessage(client, message);
      } catch (error) {
        logger(`WebSocket message error: ${error}`);
        sendMessage(ws, {
          type: 'error',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    });

    // Handle disconnect
    ws.on('close', () => {
      clients.delete(ws);
      logger(`WebSocket disconnected: session=${sessionId}`);
    });

    // Handle errors
    ws.on('error', (error) => {
      logger(`WebSocket error: ${error}`);
      clients.delete(ws);
    });
  });

  async function handleClientMessage(client: WebSocketClient, message: ClientMessage) {
    const { ws, agent, sessionId } = client;
    const effectiveSessionId = message.sessionId || sessionId;

    switch (message.type) {
      case 'ping':
        sendMessage(ws, {
          type: 'pong',
          timestamp: new Date().toISOString(),
        });
        break;

      case 'typing':
        sendMessage(ws, {
          type: 'typing_ack',
        });
        break;

      case 'message':
        if (!message.content) {
          sendMessage(ws, {
            type: 'error',
            error: 'Message content required',
          });
          return;
        }

        await handleChatMessage(client, message.content, effectiveSessionId, message.metadata);
        break;

      default:
        sendMessage(ws, {
          type: 'error',
          error: `Unknown message type: ${(message as any).type}`,
        });
    }
  }

  async function handleChatMessage(
    client: WebSocketClient,
    content: string,
    sessionId: string,
    metadata?: Record<string, unknown>
  ) {
    const { ws, agent } = client;
    let fullResponse = '';

    try {
      // Check if orchestrator supports streaming
      const streamingProvider = orchestratorProvider as any;

      if (typeof streamingProvider.sendMessageStream === 'function') {
        // Use streaming if available
        const stream = await streamingProvider.sendMessageStream(agent, {
          text: content,
          sessionId,
          metadata,
        });

        for await (const event of stream) {
          if (event.type === 'token') {
            fullResponse += event.content || '';
            sendMessage(ws, {
              type: 'token',
              content: event.content,
              sessionId,
            });
          } else if (event.type === 'tool_call') {
            sendMessage(ws, {
              type: 'tool_call',
              toolName: event.toolName,
              toolArgs: event.toolArgs,
              sessionId,
            });
          } else if (event.type === 'tool_result') {
            sendMessage(ws, {
              type: 'tool_result',
              toolName: event.toolName,
              toolResult: event.toolResult,
              sessionId,
            });
          }
        }
      } else {
        // Fallback: simulate streaming by sending tokens one by one
        const response = await orchestratorProvider.sendMessage(agent, {
          text: content,
          sessionId,
          metadata,
        });

        fullResponse = response.response;

        // Simulate token streaming
        const words = fullResponse.split(' ');
        for (let i = 0; i < words.length; i++) {
          const token = i === 0 ? words[i] : ' ' + words[i];
          sendMessage(ws, {
            type: 'token',
            content: token,
            sessionId,
          });

          // Small delay to simulate streaming
          await sleep(10);
        }
      }

      // Send completion
      sendMessage(ws, {
        type: 'done',
        sessionId,
        fullResponse,
      });
    } catch (error) {
      logger(`Chat message error: ${error}`);
      sendMessage(ws, {
        type: 'error',
        error: error instanceof Error ? error.message : 'Failed to process message',
        sessionId,
      });
    }
  }

  function parseMessage(data: any): ClientMessage | null {
    try {
      const str = data.toString();
      const parsed = JSON.parse(str);
      return parsed;
    } catch {
      return null;
    }
  }

  function sendMessage(ws: WebSocket, message: ServerMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  return {
    wss,
    clients,
    close: () => {
      wss.close();
      clients.forEach((_, ws) => ws.close());
      clients.clear();
    },
  };
}
