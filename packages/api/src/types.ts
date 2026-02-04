import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

// ============================================================================
// Configuration Types
// ============================================================================

export interface AppConfig {
  cors?: CorsConfig;
  logger?: LoggerFunction;
  rateLimit?: RateLimitConfig;
  agentStore?: AgentStore;
  orchestratorProvider?: OrchestratorProvider;
  keyStore?: KeyStore;
  webhookHandler?: WebhookHandler;
  sessionStore?: SessionStore;
}

// Forward declaration - actual type defined in stores/sessions.ts
export interface SessionStore {
  create(data: { agentId: string; channel?: string; metadata?: Record<string, unknown> }, userId?: string): Promise<any>;
  findById(id: string): Promise<any | null>;
  findByAgentId(agentId: string, options?: any): Promise<{ sessions: any[]; total: number }>;
  findByUserId(userId: string, options?: any): Promise<{ sessions: any[]; total: number }>;
  addMessage(sessionId: string, message: any): Promise<any>;
  end(id: string): Promise<any | null>;
  updateActivity(id: string): Promise<void>;
  getMessages(sessionId: string, options?: any): Promise<any[]>;
}

// Webhook handler type (defined inline to avoid circular import)
export type WebhookHandler = (
  payload: WebhookPayload,
  headers: Record<string, string | undefined>,
  rawBody: string
) => Promise<{
  success: boolean;
  response?: { text: string; metadata?: Record<string, unknown> };
  error?: string;
}>;

export interface WebhookPayload {
  id?: string;
  userId?: string;
  chatId?: string;
  text?: string;
  content?: string;
  username?: string;
  timestamp?: string | number;
  metadata?: Record<string, unknown>;
}

// Forward declaration - actual type defined in providers/orchestrator.ts
export interface OrchestratorProvider {
  sendMessage(
    agent: Agent,
    request: SendMessageRequest
  ): Promise<SendMessageResponse>;
}

export interface CorsConfig {
  origin?: string | string[] | boolean;
  credentials?: boolean;
}

export interface RateLimitConfig {
  windowMs?: number;
  max?: number;
}

export type LoggerFunction = (message: string) => void;

// ============================================================================
// API Response Types
// ============================================================================

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
  version: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  details?: unknown;
}

// ============================================================================
// Agent Types
// ============================================================================

export const AgentStatusSchema = z.enum(['active', 'idle', 'error', 'disabled']);
export type AgentStatus = z.infer<typeof AgentStatusSchema>;

export const CreateAgentSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  persona: z.string().optional(),
  model: z.string().default('qwen2.5:72b'),
  systemPrompt: z.string().optional(),
  tools: z.array(z.string()).default([]),
});

export type CreateAgentRequest = z.infer<typeof CreateAgentSchema>;

export const UpdateAgentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  persona: z.string().optional(),
  model: z.string().optional(),
  systemPrompt: z.string().optional(),
  tools: z.array(z.string()).optional(),
  status: AgentStatusSchema.optional(),
});

export type UpdateAgentRequest = z.infer<typeof UpdateAgentSchema>;

export interface Agent {
  id: string;
  name: string;
  persona: string | null;
  model: string;
  systemPrompt: string | null;
  tools: string[];
  status: AgentStatus;
  ownerId: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface AgentResponse {
  id: string;
  name: string;
  persona: string | null;
  model: string;
  systemPrompt: string | null;
  tools: string[];
  status: AgentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ListAgentsResponse {
  agents: AgentResponse[];
  total: number;
  page: number;
  pageSize: number;
}

// ============================================================================
// Message Types
// ============================================================================

export const SendMessageSchema = z.object({
  text: z.string().min(1, 'Message text is required'),
  sessionId: z.string().uuid().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type SendMessageRequest = z.infer<typeof SendMessageSchema>;

export interface SendMessageResponse {
  response: string;
  sessionId: string;
  toolsUsed: string[];
  tokensUsed?: {
    input: number;
    output: number;
  };
}

// ============================================================================
// Middleware Types
// ============================================================================

export type ErrorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => void;

// ============================================================================
// Store Interface (for testing with in-memory, production with DB)
// ============================================================================

export interface AgentStore {
  create(data: CreateAgentRequest, ownerId?: string): Promise<Agent>;
  findById(id: string): Promise<Agent | null>;
  findAll(options?: { page?: number; pageSize?: number }): Promise<{ agents: Agent[]; total: number }>;
  update(id: string, data: UpdateAgentRequest): Promise<Agent | null>;
  softDelete(id: string): Promise<boolean>;
}

// ============================================================================
// API Key Types
// ============================================================================

export const KeyProviderSchema = z.enum(['openai', 'anthropic', 'ollama', 'replicate']);
export type KeyProvider = z.infer<typeof KeyProviderSchema>;

export const CreateKeySchema = z.object({
  provider: KeyProviderSchema,
  key: z.string().min(1, 'Key is required'),
  name: z.string().optional(),
});

export type CreateKeyRequest = z.infer<typeof CreateKeySchema>;

export interface ApiKey {
  id: string;
  ownerId: string;
  provider: KeyProvider;
  keyEncrypted: string;
  hint: string;
  name: string | null;
  createdAt: Date;
}

export interface ApiKeyResponse {
  id: string;
  provider: KeyProvider;
  hint: string;
  name: string | null;
  createdAt: string;
}

export interface KeyStore {
  create(data: CreateKeyRequest, ownerId?: string): Promise<ApiKey>;
  findById(id: string): Promise<ApiKey | null>;
  findAll(ownerId?: string): Promise<ApiKey[]>;
  delete(id: string): Promise<boolean>;
  getDecryptedKey(id: string): Promise<string | null>;
}
