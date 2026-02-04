/**
 * Gateway Bridge
 *
 * Connects messaging channels to the LangGraph orchestrator.
 */

import { EventEmitter } from 'eventemitter3';
import type {
  IncomingMessage,
  OutgoingResponse,
  ChannelProvider,
  OrchestratorClient,
  MemoryClient,
  BridgeEvents,
  SessionInfo,
} from './types.js';
import { SessionManager } from './session.js';
import {
  createErrorResponse,
  logError,
  classifyError,
  withRetry,
  type ErrorLogHandler,
} from './errors.js';

// ============================================================================
// Bridge Configuration
// ============================================================================

export interface BridgeConfig {
  /** Agent ID for this bridge */
  agentId: string;
  /** Orchestrator client */
  orchestrator: OrchestratorClient;
  /** Memory client for session persistence */
  memoryClient?: MemoryClient;
  /** System prompt for the agent */
  systemPrompt?: string;
  /** Session timeout in milliseconds */
  sessionTimeoutMs?: number;
  /** Maximum retries for operations */
  maxRetries?: number;
  /** Error log handler */
  errorLogHandler?: ErrorLogHandler;
}

// ============================================================================
// Gateway Bridge
// ============================================================================

export class GatewayBridge extends EventEmitter<BridgeEvents> {
  private orchestrator: OrchestratorClient;
  private sessionManager: SessionManager;
  private providers: Map<string, ChannelProvider> = new Map();
  private systemPrompt?: string;
  private maxRetries: number;
  private errorLogHandler?: ErrorLogHandler;
  private isRunning = false;

  constructor(config: BridgeConfig) {
    super();

    this.orchestrator = config.orchestrator;
    this.systemPrompt = config.systemPrompt;
    this.maxRetries = config.maxRetries ?? 3;
    this.errorLogHandler = config.errorLogHandler;

    this.sessionManager = new SessionManager({
      memoryClient: config.memoryClient,
      defaultAgentId: config.agentId,
      sessionTimeoutMs: config.sessionTimeoutMs,
    });
  }

  /**
   * Register a channel provider
   */
  registerProvider(provider: ChannelProvider): void {
    this.providers.set(provider.channel, provider);

    // Subscribe to messages
    provider.onMessage((msg) => this.handleMessage(msg));
  }

  /**
   * Start the bridge (connect all providers)
   */
  async start(): Promise<void> {
    if (this.isRunning) return;

    for (const provider of this.providers.values()) {
      await provider.connect();
    }

    this.isRunning = true;
  }

  /**
   * Stop the bridge
   */
  async stop(): Promise<void> {
    if (!this.isRunning) return;

    // Disconnect all providers
    for (const provider of this.providers.values()) {
      await provider.disconnect();
    }

    // Clean up sessions
    await this.sessionManager.cleanup();

    this.isRunning = false;
  }

  /**
   * Handle an incoming message
   */
  async handleMessage(msg: IncomingMessage): Promise<OutgoingResponse> {
    this.emit('message', msg);

    try {
      // Get or create session
      const session = await this.sessionManager.getOrCreateSession(
        msg.channel,
        msg.userId,
        msg.username
      );

      // Check if this is a new session
      const state = this.sessionManager.getState(msg.channel, msg.userId);
      const isNewSession = !state || state.messages.length === 0;

      if (isNewSession) {
        this.emit('session:start', session);
      }

      // Add user message to state
      this.sessionManager.addMessage(msg.channel, msg.userId, 'user', msg.text);

      // Get updated state
      const currentState = this.sessionManager.getState(msg.channel, msg.userId);

      // Invoke orchestrator with retry
      const result = await withRetry(
        () =>
          this.orchestrator.invoke({
            agentId: session.agentId,
            sessionId: session.id,
            messages: currentState?.messages ?? [],
            systemPrompt: this.systemPrompt,
          }),
        { maxRetries: this.maxRetries }
      );

      // Handle error from orchestrator
      if (result.error) {
        throw new Error(result.error);
      }

      // Add assistant response to state
      const responseText = result.response ?? 'I have nothing to say.';
      this.sessionManager.addMessage(
        msg.channel,
        msg.userId,
        'assistant',
        responseText
      );

      // Save checkpoint
      await this.saveCheckpoint(session);

      // Check if session should end
      if (result.shouldEnd) {
        await this.endSession(msg.channel, msg.userId);
      }

      // Create response
      const response: OutgoingResponse = {
        replyTo: msg.id,
        text: responseText,
      };

      this.emit('response', response, msg);

      // Send response via channel provider
      const provider = this.providers.get(msg.channel);
      if (provider) {
        await provider.send(msg.userId, response);
      }

      return response;
    } catch (error) {
      const gatewayError = classifyError(error);
      logError(
        gatewayError,
        { messageId: msg.id, channel: msg.channel, userId: msg.userId },
        this.errorLogHandler
      );

      this.emit('error', gatewayError.originalError ?? new Error(gatewayError.message), msg);

      const errorResponse = createErrorResponse(error, msg);

      // Try to send error response
      const provider = this.providers.get(msg.channel);
      if (provider) {
        try {
          await provider.send(msg.userId, errorResponse);
        } catch (sendError) {
          console.error('Failed to send error response:', sendError);
        }
      }

      return errorResponse;
    }
  }

  /**
   * Save checkpoint for a session
   */
  private async saveCheckpoint(session: SessionInfo): Promise<void> {
    try {
      await this.sessionManager.saveCheckpoint(session.channel, session.userId);
      this.emit('checkpoint:save', session.id);
    } catch (error) {
      console.error('Failed to save checkpoint:', error);
    }
  }

  /**
   * End a session
   */
  private async endSession(
    channel: IncomingMessage['channel'],
    userId: string
  ): Promise<void> {
    const session = this.sessionManager
      .getActiveSessions()
      .find((s) => s.channel === channel && s.userId === userId);

    if (session) {
      await this.sessionManager.endSession(channel, userId);
      this.emit('session:end', session);
    }
  }

  /**
   * Get session manager for testing
   */
  getSessionManager(): SessionManager {
    return this.sessionManager;
  }

  /**
   * Get active sessions
   */
  getActiveSessions(): SessionInfo[] {
    return this.sessionManager.getActiveSessions();
  }
}

// ============================================================================
// Factory Function
// ============================================================================

/**
 * Create a bridge with the given configuration
 */
export function createBridge(config: BridgeConfig): GatewayBridge {
  return new GatewayBridge(config);
}
