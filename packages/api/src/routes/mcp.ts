/**
 * MCP Server Management API Routes
 */
import { Router, Request, Response } from 'express';
import { z } from 'zod';

const router = Router();

/**
 * MCP server configuration schema
 */
const MCPServerConfigSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  command: z.string().min(1, 'Command is required'),
  args: z.array(z.string()).optional().default([]),
  env: z.record(z.string()).optional().default({}),
  autoConnect: z.boolean().optional().default(false),
});

type MCPServerConfig = z.infer<typeof MCPServerConfigSchema>;

/**
 * Server status
 */
type MCPServerStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Full server info
 */
interface MCPServerInfo extends MCPServerConfig {
  status: MCPServerStatus;
  toolCount: number;
  resourceCount: number;
  promptCount: number;
  error?: string;
  lastUpdated: string;
}

// In-memory store for MCP servers
// In production, this would be persisted to database
const mcpServers: Map<string, MCPServerInfo> = new Map();

/**
 * GET /api/mcp/servers
 * List all configured MCP servers
 */
router.get('/servers', (req: Request, res: Response) => {
  const servers = Array.from(mcpServers.values());
  res.json({ servers });
});

/**
 * GET /api/mcp/servers/:name
 * Get a specific MCP server
 */
router.get('/servers/:name', (req: Request, res: Response) => {
  const { name } = req.params;
  const server = mcpServers.get(name);

  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }

  res.json({ server });
});

/**
 * POST /api/mcp/servers
 * Add a new MCP server configuration
 */
router.post('/servers', (req: Request, res: Response) => {
  const result = MCPServerConfigSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: 'Invalid server configuration',
      details: result.error.errors,
    });
  }

  const config = result.data;

  // Check if server already exists
  if (mcpServers.has(config.name)) {
    return res.status(409).json({ error: 'Server with this name already exists' });
  }

  // Create server info
  const serverInfo: MCPServerInfo = {
    ...config,
    status: 'disconnected',
    toolCount: 0,
    resourceCount: 0,
    promptCount: 0,
    lastUpdated: new Date().toISOString(),
  };

  mcpServers.set(config.name, serverInfo);

  res.status(201).json({ server: serverInfo });
});

/**
 * PUT /api/mcp/servers/:name
 * Update an MCP server configuration
 */
router.put('/servers/:name', (req: Request, res: Response) => {
  const { name } = req.params;
  const existing = mcpServers.get(name);

  if (!existing) {
    return res.status(404).json({ error: 'Server not found' });
  }

  const result = MCPServerConfigSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: 'Invalid server configuration',
      details: result.error.errors,
    });
  }

  const config = result.data;

  // If name changed, check for conflicts
  if (config.name !== name && mcpServers.has(config.name)) {
    return res.status(409).json({ error: 'Server with this name already exists' });
  }

  // Update server info
  const serverInfo: MCPServerInfo = {
    ...existing,
    ...config,
    lastUpdated: new Date().toISOString(),
  };

  // If name changed, delete old entry
  if (config.name !== name) {
    mcpServers.delete(name);
  }

  mcpServers.set(config.name, serverInfo);

  res.json({ server: serverInfo });
});

/**
 * DELETE /api/mcp/servers/:name
 * Remove an MCP server configuration
 */
router.delete('/servers/:name', (req: Request, res: Response) => {
  const { name } = req.params;

  if (!mcpServers.has(name)) {
    return res.status(404).json({ error: 'Server not found' });
  }

  mcpServers.delete(name);

  res.status(204).send();
});

/**
 * POST /api/mcp/servers/:name/connect
 * Connect to an MCP server
 */
router.post('/servers/:name/connect', (req: Request, res: Response) => {
  const { name } = req.params;
  const server = mcpServers.get(name);

  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }

  // Update status to connecting
  server.status = 'connecting';
  server.lastUpdated = new Date().toISOString();
  mcpServers.set(name, server);

  // Simulate connection (in production, this would use the actual MCP client)
  setTimeout(() => {
    const updatedServer = mcpServers.get(name);
    if (updatedServer && updatedServer.status === 'connecting') {
      updatedServer.status = 'connected';
      updatedServer.toolCount = 3; // Simulated
      updatedServer.resourceCount = 1;
      updatedServer.promptCount = 1;
      updatedServer.lastUpdated = new Date().toISOString();
      mcpServers.set(name, updatedServer);
    }
  }, 1000);

  res.json({ message: 'Connection initiated', server });
});

/**
 * POST /api/mcp/servers/:name/disconnect
 * Disconnect from an MCP server
 */
router.post('/servers/:name/disconnect', (req: Request, res: Response) => {
  const { name } = req.params;
  const server = mcpServers.get(name);

  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }

  // Update status
  server.status = 'disconnected';
  server.toolCount = 0;
  server.resourceCount = 0;
  server.promptCount = 0;
  server.lastUpdated = new Date().toISOString();
  mcpServers.set(name, server);

  res.json({ message: 'Disconnected', server });
});

/**
 * GET /api/mcp/servers/:name/tools
 * Get tools provided by an MCP server
 */
router.get('/servers/:name/tools', (req: Request, res: Response) => {
  const { name } = req.params;
  const server = mcpServers.get(name);

  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }

  if (server.status !== 'connected') {
    return res.json({ tools: [] });
  }

  // Simulated tools (in production, this would come from actual MCP client)
  const tools = [
    {
      name: `${name}/write_memory`,
      description: 'Write a value to memory',
      inputSchema: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          value: { type: 'string' },
        },
        required: ['key', 'value'],
      },
    },
    {
      name: `${name}/read_memory`,
      description: 'Read a value from memory',
      inputSchema: {
        type: 'object',
        properties: {
          key: { type: 'string' },
        },
        required: ['key'],
      },
    },
    {
      name: `${name}/search_memory`,
      description: 'Search memories by query',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          limit: { type: 'number' },
        },
        required: ['query'],
      },
    },
  ];

  res.json({ tools });
});

/**
 * GET /api/mcp/servers/:name/resources
 * Get resources provided by an MCP server
 */
router.get('/servers/:name/resources', (req: Request, res: Response) => {
  const { name } = req.params;
  const server = mcpServers.get(name);

  if (!server) {
    return res.status(404).json({ error: 'Server not found' });
  }

  if (server.status !== 'connected') {
    return res.json({ resources: [] });
  }

  // Simulated resources
  const resources = [
    {
      uri: `${name}/memory://context`,
      name: 'Project Context',
      description: 'Current project context and state',
      mimeType: 'application/json',
    },
  ];

  res.json({ resources });
});

// For testing - allows clearing the store
export function clearMCPServers(): void {
  mcpServers.clear();
}

export default router;
