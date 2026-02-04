/**
 * Gateway Types
 *
 * Common types for the messaging gateway.
 */

import type { Channel } from '@cnidarian/core';

// ============================================================================
// Incoming Messages
// ============================================================================

export interface IncomingMessage {
  /** Unique message ID */
  id: string;
  /** Source channel */
  channel: Channel;
  /** User identifier on the channel */
  userId: string;
  /** Optional username */
  username?: string;
  /** Message content */
  text: string;
  /** Optional metadata */
  metadata?: Record<string, unknown>;
  /** Message timestamp */
  timestamp: Date;
}

// ============================================================================
// Outgoing Responses
// ============================================================================

export interface OutgoingResponse {
  /** Original message ID this responds to */
  replyTo?: string;
  /** Response text */
  text: string;
  /** Optional structured data for adapters */
  data?: Record<string, unknown>;
  /** Error flag */
  isError?: boolean;
  /** Metadata for the response */
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Session Types
// ============================================================================

export interface SessionInfo {
  /** Unique session identifier */
  id: string;
  /** Agent handling this session */
  agentId: string;
  /** Source channel */
  channel: Channel;
  /** User identifier */
  userId: string;
  /** Session start time */
  startedAt: Date;
  /** Last activity time */
  lastActivityAt: Date;
  /** Whether session is active */
  isActive: boolean;
  /** Session metadata */
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Bridge Events
// ============================================================================

export type BridgeEventType =
  | 'message'
  | 'response'
  | 'session:start'
  | 'session:end'
  | 'error'
  | 'checkpoint:save'
  | 'checkpoint:load';

export interface BridgeEvents {
  message: (msg: IncomingMessage) => void;
  response: (res: OutgoingResponse, msg: IncomingMessage) => void;
  'session:start': (session: SessionInfo) => void;
  'session:end': (session: SessionInfo) => void;
  error: (error: Error, msg?: IncomingMessage) => void;
  'checkpoint:save': (sessionId: string) => void;
  'checkpoint:load': (sessionId: string) => void;
}

// ============================================================================
// Channel Provider Interface
// ============================================================================

export interface ChannelProvider {
  /** Channel type */
  channel: Channel;
  /** Subscribe to incoming messages */
  onMessage(handler: (msg: IncomingMessage) => void): void;
  /** Send a response */
  send(userId: string, response: OutgoingResponse): Promise<void>;
  /** Connect to the channel */
  connect(): Promise<void>;
  /** Disconnect from the channel */
  disconnect(): Promise<void>;
}

// ============================================================================
// Orchestrator Interface (what we need from orchestrator)
// ============================================================================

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

// ============================================================================
// Memory Client Interface (what we need from memory)
// ============================================================================

export interface MemoryClient {
  startSession(
    agentId: string,
    channel: Channel,
    userId?: string
  ): Promise<{ id: string }>;

  endSession(sessionId: string): Promise<void>;

  getSession(id: string): Promise<SessionInfo | null>;

  saveCheckpoint(
    sessionId: string,
    state: Record<string, unknown>
  ): Promise<{ id: string }>;

  loadCheckpoint(
    sessionId: string
  ): Promise<{ stateJson: Record<string, unknown> } | null>;

  pruneCheckpoints(sessionId: string, keepCount: number): Promise<number>;
}

// ============================================================================
// Gateway Bridge Interface
// ============================================================================

export interface GatewayBridge {
  /** Process an incoming message and return a response */
  processMessage(message: IncomingMessage): Promise<OutgoingResponse>;
  /** Start the bridge */
  start(): Promise<void>;
  /** Stop the bridge */
  stop(): Promise<void>;
  /** Subscribe to events */
  on<K extends keyof BridgeEvents>(event: K, handler: BridgeEvents[K]): void;
  /** Unsubscribe from events */
  off<K extends keyof BridgeEvents>(event: K, handler: BridgeEvents[K]): void;
  /** Emit an event */
  emit<K extends keyof BridgeEvents>(
    event: K,
    ...args: Parameters<BridgeEvents[K]>
  ): void;
}

// ============================================================================
// Channel Adapter Interface
// ============================================================================

export interface ChannelAdapter {
  /** Adapter name/identifier */
  name: string;
  /** Whether adapter is currently running */
  isRunning: boolean;
  /** Start the adapter */
  start(): Promise<void>;
  /** Stop the adapter */
  stop(): Promise<void>;
  /** Send a message to a chat */
  sendMessage(message: OutgoingMessage): Promise<void>;
}

export interface OutgoingMessage {
  /** Chat ID to send to */
  channelChatId: string;
  /** Message content */
  content: string;
  /** Optional attachments */
  attachments?: MessageAttachment[];
  /** Optional metadata */
  metadata?: Record<string, unknown>;
}

export interface MessageAttachment {
  /** Attachment type */
  type: 'photo' | 'document' | 'audio' | 'video' | 'voice';
  /** File ID (for downloaded files) */
  fileId?: string;
  /** File URL (for URLs) */
  url?: string;
  /** File name */
  fileName?: string;
  /** MIME type */
  mimeType?: string;
  /** File size in bytes */
  fileSize?: number;
}
