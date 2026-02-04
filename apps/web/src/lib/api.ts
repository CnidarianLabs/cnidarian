import axios from 'axios';

// ============================================================================
// API Client Configuration
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============================================================================
// Auth Token Management
// ============================================================================

let authTokenGetter: (() => Promise<string | null>) | null = null;

/**
 * Set the auth token getter function
 * Called from the auth provider to inject token retrieval
 */
export function setAuthTokenGetter(getter: () => Promise<string | null>) {
  authTokenGetter = getter;
}

/**
 * Clear the auth token getter (on logout)
 */
export function clearAuthTokenGetter() {
  authTokenGetter = null;
}

// Add request interceptor to include auth token
api.interceptors.request.use(
  async (config) => {
    if (authTokenGetter) {
      try {
        const token = await authTokenGetter();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.warn('Failed to get auth token:', error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for 401 handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Emit auth error event for global handling
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// ============================================================================
// Type Definitions
// ============================================================================

export type AgentStatus = 'active' | 'idle' | 'error' | 'disabled';

export interface Agent {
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
  agents: Agent[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateAgentRequest {
  name: string;
  persona?: string;
  model?: string;
  systemPrompt?: string;
  tools?: string[];
}

export interface UpdateAgentRequest {
  name?: string;
  persona?: string;
  model?: string;
  systemPrompt?: string;
  tools?: string[];
  status?: AgentStatus;
}

export interface ListAgentsOptions {
  page?: number;
  pageSize?: number;
}

// ============================================================================
// Agents API
// ============================================================================

export const agentsApi = {
  /**
   * List all agents with optional pagination
   */
  async list(options?: ListAgentsOptions): Promise<ListAgentsResponse> {
    const params = new URLSearchParams();
    if (options?.page) params.set('page', String(options.page));
    if (options?.pageSize) params.set('pageSize', String(options.pageSize));

    const url = params.toString()
      ? `/api/agents?${params.toString()}`
      : '/api/agents';

    const response = await api.get<ListAgentsResponse>(url);
    return response.data;
  },

  /**
   * Get a single agent by ID
   */
  async get(id: string): Promise<Agent> {
    const response = await api.get<Agent>(`/api/agents/${id}`);
    return response.data;
  },

  /**
   * Create a new agent
   */
  async create(data: CreateAgentRequest): Promise<Agent> {
    const response = await api.post<Agent>('/api/agents', data);
    return response.data;
  },

  /**
   * Update an existing agent
   */
  async update(id: string, data: UpdateAgentRequest): Promise<Agent> {
    const response = await api.patch<Agent>(`/api/agents/${id}`, data);
    return response.data;
  },

  /**
   * Delete an agent (soft delete)
   */
  async delete(id: string): Promise<void> {
    await api.delete(`/api/agents/${id}`);
  },
};

// ============================================================================
// Query Keys
// ============================================================================

// ============================================================================
// Message/Chat Types
// ============================================================================

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: ToolCall[];
  createdAt: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
  status: 'pending' | 'running' | 'success' | 'error';
}

export interface SendMessageRequest {
  agentId: string;
  text: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
}

export interface SendMessageResponse {
  response: string;
  sessionId: string;
  toolsUsed: string[];
  tokensUsed?: {
    input: number;
    output: number;
  };
}

export interface Session {
  id: string;
  agentId: string;
  createdAt: string;
  messageCount: number;
}

export interface MessagesResponse {
  messages: Message[];
  sessionId: string;
}

export interface SessionsResponse {
  sessions: Session[];
}

// ============================================================================
// Messages API
// ============================================================================

export const messagesApi = {
  /**
   * Send a message to an agent
   */
  async send(request: SendMessageRequest): Promise<SendMessageResponse> {
    const { agentId, ...body } = request;
    const response = await api.post<SendMessageResponse>(
      `/api/agents/${agentId}/message`,
      body
    );
    return response.data;
  },

  /**
   * Get messages for a session
   */
  async getMessages(sessionId: string): Promise<MessagesResponse> {
    const response = await api.get<MessagesResponse>(
      `/api/sessions/${sessionId}/messages`
    );
    return response.data;
  },

  /**
   * Get sessions for an agent
   */
  async getSessions(agentId: string): Promise<SessionsResponse> {
    const response = await api.get<SessionsResponse>(
      `/api/agents/${agentId}/sessions`
    );
    return response.data;
  },
};

// ============================================================================
// Query Keys
// ============================================================================

export const queryKeys = {
  agents: {
    all: ['agents'] as const,
    lists: () => [...queryKeys.agents.all, 'list'] as const,
    list: (options?: ListAgentsOptions) =>
      [...queryKeys.agents.lists(), options] as const,
    details: () => [...queryKeys.agents.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.agents.details(), id] as const,
  },
  sessions: {
    all: ['sessions'] as const,
    byAgent: (agentId: string) => [...queryKeys.sessions.all, 'agent', agentId] as const,
  },
  messages: {
    all: ['messages'] as const,
    bySession: (sessionId: string) => [...queryKeys.messages.all, sessionId] as const,
  },
  mcpServers: {
    all: ['mcp-servers'] as const,
    lists: () => [...queryKeys.mcpServers.all, 'list'] as const,
    detail: (name: string) => [...queryKeys.mcpServers.all, 'detail', name] as const,
    tools: (name: string) => [...queryKeys.mcpServers.all, 'tools', name] as const,
    resources: (name: string) => [...queryKeys.mcpServers.all, 'resources', name] as const,
  },
};

// ============================================================================
// MCP Server Types
// ============================================================================

export type MCPServerStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface MCPServerConfig {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
  autoConnect?: boolean;
}

export interface MCPServerInfo extends MCPServerConfig {
  status: MCPServerStatus;
  toolCount: number;
  resourceCount: number;
  promptCount: number;
  error?: string;
  lastUpdated: string;
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface MCPResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

export interface MCPServersResponse {
  servers: MCPServerInfo[];
}

export interface MCPServerResponse {
  server: MCPServerInfo;
}

export interface MCPToolsResponse {
  tools: MCPTool[];
}

export interface MCPResourcesResponse {
  resources: MCPResource[];
}

// ============================================================================
// MCP Servers API
// ============================================================================

export const mcpServersApi = {
  /**
   * List all configured MCP servers
   */
  async list(): Promise<MCPServersResponse> {
    const response = await api.get<MCPServersResponse>('/api/mcp/servers');
    return response.data;
  },

  /**
   * Get a specific MCP server by name
   */
  async get(name: string): Promise<MCPServerResponse> {
    const response = await api.get<MCPServerResponse>(`/api/mcp/servers/${name}`);
    return response.data;
  },

  /**
   * Add a new MCP server configuration
   */
  async create(config: MCPServerConfig): Promise<MCPServerResponse> {
    const response = await api.post<MCPServerResponse>('/api/mcp/servers', config);
    return response.data;
  },

  /**
   * Update an MCP server configuration
   */
  async update(name: string, config: MCPServerConfig): Promise<MCPServerResponse> {
    const response = await api.put<MCPServerResponse>(`/api/mcp/servers/${name}`, config);
    return response.data;
  },

  /**
   * Delete an MCP server configuration
   */
  async delete(name: string): Promise<void> {
    await api.delete(`/api/mcp/servers/${name}`);
  },

  /**
   * Connect to an MCP server
   */
  async connect(name: string): Promise<MCPServerResponse> {
    const response = await api.post<MCPServerResponse>(`/api/mcp/servers/${name}/connect`);
    return response.data;
  },

  /**
   * Disconnect from an MCP server
   */
  async disconnect(name: string): Promise<MCPServerResponse> {
    const response = await api.post<MCPServerResponse>(`/api/mcp/servers/${name}/disconnect`);
    return response.data;
  },

  /**
   * Get tools provided by an MCP server
   */
  async getTools(name: string): Promise<MCPToolsResponse> {
    const response = await api.get<MCPToolsResponse>(`/api/mcp/servers/${name}/tools`);
    return response.data;
  },

  /**
   * Get resources provided by an MCP server
   */
  async getResources(name: string): Promise<MCPResourcesResponse> {
    const response = await api.get<MCPResourcesResponse>(`/api/mcp/servers/${name}/resources`);
    return response.data;
  },
};
