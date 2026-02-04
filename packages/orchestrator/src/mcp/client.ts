/**
 * MCP Client for connecting to Model Context Protocol servers
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { EventEmitter } from 'events';
import type {
  MCPServerConfig,
  MCPServerInfo,
  MCPServerStatus,
  MCPToolDefinition,
  MCPResourceDefinition,
  MCPPromptDefinition,
  MCPToolResult,
  MCPContent,
  MCPClientEvents,
} from './types.js';

/**
 * Client for managing connections to MCP servers
 *
 * @example
 * ```typescript
 * const mcpClient = new MCPClient();
 *
 * // Connect to a server
 * await mcpClient.connect({
 *   name: 'memory-bank',
 *   command: 'npx',
 *   args: ['-y', '@anthropic/memory-bank-mcp'],
 * });
 *
 * // List available tools
 * const tools = mcpClient.getTools();
 *
 * // Call a tool
 * const result = await mcpClient.callTool('memory-bank/write_memory', {
 *   key: 'my-key',
 *   value: 'my-value',
 * });
 *
 * // Disconnect
 * await mcpClient.disconnect('memory-bank');
 * ```
 */
export class MCPClient extends EventEmitter {
  private clients: Map<string, Client> = new Map();
  private transports: Map<string, StdioClientTransport> = new Map();
  private serverInfo: Map<string, MCPServerInfo> = new Map();
  private tools: Map<string, MCPToolDefinition> = new Map();
  private resources: Map<string, MCPResourceDefinition> = new Map();
  private prompts: Map<string, MCPPromptDefinition> = new Map();

  constructor() {
    super();
  }

  /**
   * Connect to an MCP server
   */
  async connect(config: MCPServerConfig): Promise<MCPServerInfo> {
    // Check if already connected
    if (this.clients.has(config.name)) {
      throw new Error(`Server "${config.name}" is already connected`);
    }

    // Update status to connecting
    const initialInfo: MCPServerInfo = {
      name: config.name,
      status: 'connecting',
      tools: [],
      resources: [],
      prompts: [],
      lastUpdated: new Date(),
    };
    this.serverInfo.set(config.name, initialInfo);

    try {
      // Create transport
      const transport = new StdioClientTransport({
        command: config.command,
        args: config.args,
        env: config.env,
      });

      // Create client
      const client = new Client(
        {
          name: 'cnidarian-orchestrator',
          version: '1.0.0',
        },
        {
          capabilities: {
            tools: {},
            resources: {},
            prompts: {},
          },
        }
      );

      // Connect
      await client.connect(transport);

      // Store client and transport
      this.clients.set(config.name, client);
      this.transports.set(config.name, transport);

      // Discover capabilities
      const serverTools = await this.discoverTools(config.name, client);
      const serverResources = await this.discoverResources(config.name, client);
      const serverPrompts = await this.discoverPrompts(config.name, client);

      // Update server info
      const info: MCPServerInfo = {
        name: config.name,
        status: 'connected',
        tools: serverTools,
        resources: serverResources,
        prompts: serverPrompts,
        lastUpdated: new Date(),
      };
      this.serverInfo.set(config.name, info);

      // Emit events
      this.emit('connected', config.name, info);
      this.emit('toolsUpdated', this.getTools());
      this.emit('resourcesUpdated', this.getResources());

      return info;
    } catch (error) {
      // Update status to error
      const errorInfo: MCPServerInfo = {
        name: config.name,
        status: 'error',
        tools: [],
        resources: [],
        prompts: [],
        error: error instanceof Error ? error.message : String(error),
        lastUpdated: new Date(),
      };
      this.serverInfo.set(config.name, errorInfo);

      this.emit('error', config.name, error instanceof Error ? error : new Error(String(error)));

      throw error;
    }
  }

  /**
   * Disconnect from an MCP server
   */
  async disconnect(name: string): Promise<void> {
    const client = this.clients.get(name);
    const transport = this.transports.get(name);

    if (!client) {
      throw new Error(`Server "${name}" is not connected`);
    }

    try {
      await client.close();
    } catch {
      // Ignore close errors
    }

    // Clean up
    this.clients.delete(name);
    this.transports.delete(name);

    // Remove tools/resources/prompts from this server
    for (const key of this.tools.keys()) {
      if (key.startsWith(`${name}/`)) {
        this.tools.delete(key);
      }
    }
    for (const key of this.resources.keys()) {
      if (key.startsWith(`${name}/`)) {
        this.resources.delete(key);
      }
    }
    for (const key of this.prompts.keys()) {
      if (key.startsWith(`${name}/`)) {
        this.prompts.delete(key);
      }
    }

    // Update server info
    this.serverInfo.set(name, {
      name,
      status: 'disconnected',
      tools: [],
      resources: [],
      prompts: [],
      lastUpdated: new Date(),
    });

    // Emit events
    this.emit('disconnected', name);
    this.emit('toolsUpdated', this.getTools());
    this.emit('resourcesUpdated', this.getResources());
  }

  /**
   * Disconnect from all servers
   */
  async disconnectAll(): Promise<void> {
    const names = Array.from(this.clients.keys());
    await Promise.all(names.map((name) => this.disconnect(name)));
  }

  /**
   * Call a tool on an MCP server
   */
  async callTool(toolName: string, args: Record<string, unknown>): Promise<MCPToolResult> {
    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool "${toolName}" not found`);
    }

    const client = this.clients.get(tool.serverName);
    if (!client) {
      throw new Error(`Server "${tool.serverName}" is not connected`);
    }

    const result = await client.callTool({
      name: tool.originalName,
      arguments: args,
    });

    return {
      content: (result.content as MCPContent[]) || [],
      isError: result.isError,
    };
  }

  /**
   * Read a resource from an MCP server
   */
  async readResource(uri: string): Promise<MCPContent[]> {
    const resource = this.resources.get(uri);
    if (!resource) {
      throw new Error(`Resource "${uri}" not found`);
    }

    const client = this.clients.get(resource.serverName);
    if (!client) {
      throw new Error(`Server "${resource.serverName}" is not connected`);
    }

    const result = await client.readResource({
      uri: resource.originalUri,
    });

    return (result.contents as MCPContent[]) || [];
  }

  /**
   * Get a prompt from an MCP server
   */
  async getPrompt(
    promptName: string,
    args?: Record<string, string>
  ): Promise<{ description?: string; messages: Array<{ role: string; content: MCPContent }> }> {
    const prompt = this.prompts.get(promptName);
    if (!prompt) {
      throw new Error(`Prompt "${promptName}" not found`);
    }

    const client = this.clients.get(prompt.serverName);
    if (!client) {
      throw new Error(`Server "${prompt.serverName}" is not connected`);
    }

    const result = await client.getPrompt({
      name: prompt.originalName,
      arguments: args,
    });

    return {
      description: result.description,
      messages: (result.messages as Array<{ role: string; content: MCPContent }>) || [],
    };
  }

  /**
   * Get all available tools across all connected servers
   */
  getTools(): MCPToolDefinition[] {
    return Array.from(this.tools.values());
  }

  /**
   * Get tools from a specific server
   */
  getToolsFromServer(serverName: string): MCPToolDefinition[] {
    return Array.from(this.tools.values()).filter((t) => t.serverName === serverName);
  }

  /**
   * Get all available resources across all connected servers
   */
  getResources(): MCPResourceDefinition[] {
    return Array.from(this.resources.values());
  }

  /**
   * Get resources from a specific server
   */
  getResourcesFromServer(serverName: string): MCPResourceDefinition[] {
    return Array.from(this.resources.values()).filter((r) => r.serverName === serverName);
  }

  /**
   * Get all available prompts across all connected servers
   */
  getPrompts(): MCPPromptDefinition[] {
    return Array.from(this.prompts.values());
  }

  /**
   * Get info about a specific server
   */
  getServerInfo(name: string): MCPServerInfo | undefined {
    return this.serverInfo.get(name);
  }

  /**
   * Get info about all servers
   */
  getAllServerInfo(): MCPServerInfo[] {
    return Array.from(this.serverInfo.values());
  }

  /**
   * Check if a server is connected
   */
  isConnected(name: string): boolean {
    return this.clients.has(name);
  }

  /**
   * Get list of connected server names
   */
  getConnectedServers(): string[] {
    return Array.from(this.clients.keys());
  }

  // Private methods

  private async discoverTools(serverName: string, client: Client): Promise<MCPToolDefinition[]> {
    try {
      const result = await client.listTools();
      const tools: MCPToolDefinition[] = [];

      for (const tool of result.tools || []) {
        const fullName = `${serverName}/${tool.name}`;
        const toolDef: MCPToolDefinition = {
          name: fullName,
          originalName: tool.name,
          serverName,
          description: tool.description,
          inputSchema: tool.inputSchema as Record<string, unknown>,
        };
        this.tools.set(fullName, toolDef);
        tools.push(toolDef);
      }

      return tools;
    } catch {
      // Server may not support tools
      return [];
    }
  }

  private async discoverResources(
    serverName: string,
    client: Client
  ): Promise<MCPResourceDefinition[]> {
    try {
      const result = await client.listResources();
      const resources: MCPResourceDefinition[] = [];

      for (const resource of result.resources || []) {
        const fullUri = `${serverName}/${resource.uri}`;
        const resourceDef: MCPResourceDefinition = {
          uri: fullUri,
          originalUri: resource.uri,
          serverName,
          name: resource.name,
          description: resource.description,
          mimeType: resource.mimeType,
        };
        this.resources.set(fullUri, resourceDef);
        resources.push(resourceDef);
      }

      return resources;
    } catch {
      // Server may not support resources
      return [];
    }
  }

  private async discoverPrompts(
    serverName: string,
    client: Client
  ): Promise<MCPPromptDefinition[]> {
    try {
      const result = await client.listPrompts();
      const prompts: MCPPromptDefinition[] = [];

      for (const prompt of result.prompts || []) {
        const fullName = `${serverName}/${prompt.name}`;
        const promptDef: MCPPromptDefinition = {
          name: fullName,
          originalName: prompt.name,
          serverName,
          description: prompt.description,
          arguments: prompt.arguments?.map((arg) => ({
            name: arg.name,
            description: arg.description,
            required: arg.required,
          })),
        };
        this.prompts.set(fullName, promptDef);
        prompts.push(promptDef);
      }

      return prompts;
    } catch {
      // Server may not support prompts
      return [];
    }
  }
}

// Type-safe event emitter
export interface MCPClient {
  on<K extends keyof MCPClientEvents>(event: K, listener: MCPClientEvents[K]): this;
  emit<K extends keyof MCPClientEvents>(event: K, ...args: Parameters<MCPClientEvents[K]>): boolean;
}
