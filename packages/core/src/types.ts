import { z } from 'zod';

// ============================================================================
// Channels
// ============================================================================

export const ChannelSchema = z.enum(['telegram', 'discord', 'whatsapp', 'api', 'webhook']);
export type Channel = z.infer<typeof ChannelSchema>;

// ============================================================================
// Agent Configuration
// ============================================================================

export const PersonaSchema = z.enum([
  'ARCHITECT',
  'AXIOM',
  'CATALYST',
  'CIPHER',
  'ECHO',
  'FLUX',
  'GUARDIAN',
  'HERALD',
  'LENS',
  'NEXUS',
  'ORACLE',
  'PRISM',
  'SENTINEL',
]);
export type Persona = z.infer<typeof PersonaSchema>;

export const AgentConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  persona: PersonaSchema.optional(),
  model: z.string().optional(),
  systemPrompt: z.string().optional(),
  tools: z.array(z.string()).optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type AgentConfig = z.infer<typeof AgentConfigSchema>;

// ============================================================================
// Messages
// ============================================================================

export const ToolCallSchema = z.object({
  id: z.string(),
  name: z.string(),
  args: z.record(z.unknown()),
});
export type ToolCall = z.infer<typeof ToolCallSchema>;

export const ToolResultSchema = z.object({
  callId: z.string(),
  success: z.boolean(),
  output: z.unknown().optional(),
  error: z.string().optional(),
});
export type ToolResult = z.infer<typeof ToolResultSchema>;

export const MessageRoleSchema = z.enum(['user', 'assistant', 'system', 'tool']);
export type MessageRole = z.infer<typeof MessageRoleSchema>;

export const MessageSchema = z.object({
  role: MessageRoleSchema,
  content: z.string(),
  toolCalls: z.array(ToolCallSchema).optional(),
  toolResults: z.array(ToolResultSchema).optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type Message = z.infer<typeof MessageSchema>;

// ============================================================================
// Memory
// ============================================================================

export const MemoryTierSchema = z.enum(['short_term', 'episodic', 'semantic']);
export type MemoryTier = z.infer<typeof MemoryTierSchema>;

export const MemoryEntrySchema = z.object({
  id: z.string(),
  agentId: z.string(),
  content: z.string(),
  tier: MemoryTierSchema,
  embedding: z.array(z.number()).optional(),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.date(),
});
export type MemoryEntry = z.infer<typeof MemoryEntrySchema>;

// ============================================================================
// Session State
// ============================================================================

export const SessionStateSchema = z.object({
  sessionId: z.string(),
  agentId: z.string(),
  channel: ChannelSchema,
  messages: z.array(MessageSchema),
  memories: z.array(MemoryEntrySchema),
  toolResults: z.array(ToolResultSchema).optional(),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type SessionState = z.infer<typeof SessionStateSchema>;

// ============================================================================
// Checkpoint
// ============================================================================

export const CheckpointSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  state: SessionStateSchema,
  createdAt: z.date(),
});
export type Checkpoint = z.infer<typeof CheckpointSchema>;

// ============================================================================
// Tool Definitions
// ============================================================================

export const ToolParameterSchema = z.object({
  name: z.string(),
  type: z.enum(['string', 'number', 'boolean', 'object', 'array']),
  description: z.string(),
  required: z.boolean().default(true),
});
export type ToolParameter = z.infer<typeof ToolParameterSchema>;

export const ToolDefinitionSchema = z.object({
  name: z.string(),
  description: z.string(),
  parameters: z.array(ToolParameterSchema),
  requiresApproval: z.boolean().default(false),
});
export type ToolDefinition = z.infer<typeof ToolDefinitionSchema>;

// ============================================================================
// Events
// ============================================================================

export const EventTypeSchema = z.enum([
  'message.received',
  'message.sent',
  'tool.called',
  'tool.completed',
  'memory.stored',
  'memory.retrieved',
  'session.started',
  'session.ended',
  'checkpoint.saved',
  'checkpoint.restored',
  'error',
]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const EventSchema = z.object({
  type: EventTypeSchema,
  agentId: z.string(),
  sessionId: z.string().optional(),
  payload: z.unknown(),
  timestamp: z.date(),
});
export type Event = z.infer<typeof EventSchema>;
