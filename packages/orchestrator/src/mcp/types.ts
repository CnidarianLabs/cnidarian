/**
 * MCP (Model Context Protocol) types for Cnidarian orchestrator
 */
import { z } from 'zod';

/**
 * Configuration for an MCP server
 */
export interface MCPServerConfig {
  /** Unique name for this server */
  name: string;
  /** Command to run the server */
  command: string;
  /** Arguments to pass to the command */
  args?: string[];
  /** Environment variables for the server process */
  env?: Record<string, string>;
  /** Whether to auto-connect on startup */
  autoConnect?: boolean;
}

/**
 * Zod schema for MCP server config validation
 */
export const MCPServerConfigSchema = z.object({
  name: z.string().min(1),
  command: z.string().min(1),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
  autoConnect: z.boolean().optional().default(false),
});

/**
 * Status of an MCP server connection
 */
export type MCPServerStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Information about a connected MCP server
 */
export interface MCPServerInfo {
  /** Server name */
  name: string;
  /** Server status */
  status: MCPServerStatus;
  /** Protocol version */
  protocolVersion?: string;
  /** Server capabilities */
  capabilities?: MCPCapabilities;
  /** Available tools */
  tools: MCPToolDefinition[];
  /** Available resources */
  resources: MCPResourceDefinition[];
  /** Available prompts */
  prompts: MCPPromptDefinition[];
  /** Error message if status is 'error' */
  error?: string;
  /** Timestamp of last status change */
  lastUpdated: Date;
}

/**
 * MCP server capabilities
 */
export interface MCPCapabilities {
  tools?: boolean;
  resources?: boolean;
  prompts?: boolean;
  logging?: boolean;
}

/**
 * Definition of an MCP tool
 */
export interface MCPToolDefinition {
  /** Full name including server prefix (e.g., "memory-bank/write_memory") */
  name: string;
  /** Original name from server */
  originalName: string;
  /** Server that provides this tool */
  serverName: string;
  /** Tool description */
  description?: string;
  /** JSON schema for input arguments */
  inputSchema?: Record<string, unknown>;
}

/**
 * Definition of an MCP resource
 */
export interface MCPResourceDefinition {
  /** Full URI including server prefix */
  uri: string;
  /** Original URI from server */
  originalUri: string;
  /** Server that provides this resource */
  serverName: string;
  /** Human-readable name */
  name?: string;
  /** Description */
  description?: string;
  /** MIME type */
  mimeType?: string;
}

/**
 * Definition of an MCP prompt
 */
export interface MCPPromptDefinition {
  /** Full name including server prefix */
  name: string;
  /** Original name from server */
  originalName: string;
  /** Server that provides this prompt */
  serverName: string;
  /** Description */
  description?: string;
  /** Arguments the prompt accepts */
  arguments?: MCPPromptArgument[];
}

/**
 * Argument for an MCP prompt
 */
export interface MCPPromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

/**
 * Result of calling an MCP tool
 */
export interface MCPToolResult {
  /** Content items returned by the tool */
  content: MCPContent[];
  /** Whether the tool call resulted in an error */
  isError?: boolean;
}

/**
 * Content item from MCP
 */
export interface MCPContent {
  type: 'text' | 'image' | 'resource';
  text?: string;
  data?: string;
  mimeType?: string;
  uri?: string;
}

/**
 * Events emitted by the MCP client
 */
export interface MCPClientEvents {
  /** Server connected */
  connected: (serverName: string, info: MCPServerInfo) => void;
  /** Server disconnected */
  disconnected: (serverName: string) => void;
  /** Server error */
  error: (serverName: string, error: Error) => void;
  /** Tools updated (added/removed) */
  toolsUpdated: (tools: MCPToolDefinition[]) => void;
  /** Resources updated */
  resourcesUpdated: (resources: MCPResourceDefinition[]) => void;
}
