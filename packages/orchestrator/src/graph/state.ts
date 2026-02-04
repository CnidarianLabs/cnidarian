/**
 * Agent State Schema
 *
 * Defines the typed state that flows through the LangGraph.
 */

import { z } from 'zod';
import type { MemoryEntry } from '@cnidarian/core';

// ============================================================================
// Local Types (to avoid conflicts with core)
// ============================================================================

export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  name?: string;
  toolCallId?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

// ============================================================================
// Tool Result Type
// ============================================================================

export interface ToolResult {
  name: string;
  result: unknown;
  error?: string;
}

// ============================================================================
// Agent State Schema
// ============================================================================

/**
 * The state that flows through the agent graph.
 * This is the "memory" of a single conversation turn.
 */
export interface AgentState {
  // Identity
  agentId: string;
  sessionId: string;

  // Conversation
  messages: Message[];
  systemPrompt?: string;

  // Context
  memories: MemoryEntry[];
  retrievedContext?: string;

  // Tool execution
  toolCalls: ToolCall[];
  toolResults: ToolResult[];

  // Output
  response?: string;
  shouldEnd: boolean;

  // Control flow
  nextNode?: string;
  interrupted?: boolean;
  pendingApproval?: {
    tool: string;
    args: Record<string, unknown>;
  };

  // Metadata
  turnCount: number;
  startedAt: Date;
  error?: string;
}

// ============================================================================
// State Reducers (for LangGraph)
// ============================================================================

/**
 * Default state values
 */
export const defaultAgentState: Partial<AgentState> = {
  messages: [],
  memories: [],
  toolCalls: [],
  toolResults: [],
  shouldEnd: false,
  turnCount: 0,
};

/**
 * Message reducer - appends new messages
 */
export function messagesReducer(
  existing: Message[],
  incoming: Message | Message[]
): Message[] {
  const newMessages = Array.isArray(incoming) ? incoming : [incoming];
  return [...existing, ...newMessages];
}

/**
 * Tool calls reducer - replaces with new calls
 */
export function toolCallsReducer(
  _existing: ToolCall[],
  incoming: ToolCall[]
): ToolCall[] {
  return incoming;
}

/**
 * Tool results reducer - appends new results
 */
export function toolResultsReducer(
  existing: ToolResult[],
  incoming: ToolResult | ToolResult[]
): ToolResult[] {
  const newResults = Array.isArray(incoming) ? incoming : [incoming];
  return [...existing, ...newResults];
}

// ============================================================================
// State Validation
// ============================================================================

/**
 * Zod schema for validating agent state
 */
export const MessageZodSchema = z.object({
  role: z.enum(['user', 'assistant', 'system', 'tool']),
  content: z.string(),
  name: z.string().optional(),
  toolCallId: z.string().optional(),
});

export const ToolCallZodSchema = z.object({
  id: z.string(),
  name: z.string(),
  arguments: z.record(z.unknown()),
});

export const ToolResultZodSchema = z.object({
  name: z.string(),
  result: z.unknown(),
  error: z.string().optional(),
});

export const AgentStateSchema = z.object({
  agentId: z.string(),
  sessionId: z.string(),
  messages: z.array(MessageZodSchema),
  systemPrompt: z.string().optional(),
  memories: z.array(z.any()),
  retrievedContext: z.string().optional(),
  toolCalls: z.array(ToolCallZodSchema),
  toolResults: z.array(ToolResultZodSchema),
  response: z.string().optional(),
  shouldEnd: z.boolean(),
  nextNode: z.string().optional(),
  interrupted: z.boolean().optional(),
  pendingApproval: z
    .object({
      tool: z.string(),
      args: z.record(z.unknown()),
    })
    .optional(),
  turnCount: z.number(),
  startedAt: z.date(),
  error: z.string().optional(),
});

/**
 * Validate state at runtime
 */
export function validateState(state: unknown): AgentState {
  return AgentStateSchema.parse(state) as AgentState;
}

/**
 * Create initial state for a new conversation
 */
export function createInitialState(
  agentId: string,
  sessionId: string,
  systemPrompt?: string
): AgentState {
  return {
    agentId,
    sessionId,
    messages: [],
    systemPrompt,
    memories: [],
    toolCalls: [],
    toolResults: [],
    shouldEnd: false,
    turnCount: 0,
    startedAt: new Date(),
  };
}
