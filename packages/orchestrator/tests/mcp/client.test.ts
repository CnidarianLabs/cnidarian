/**
 * Tests for MCP Client
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MCPClient } from '../../src/mcp/client.js';
import type { MCPServerConfig, MCPToolDefinition, MCPServerInfo } from '../../src/mcp/types.js';
import { MCPServerConfigSchema } from '../../src/mcp/types.js';

// Mock the MCP SDK
vi.mock('@modelcontextprotocol/sdk/client/index.js', () => ({
  Client: vi.fn().mockImplementation(() => ({
    connect: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    listTools: vi.fn().mockResolvedValue({
      tools: [
        {
          name: 'write_memory',
          description: 'Write to memory',
          inputSchema: { type: 'object', properties: { key: { type: 'string' } } },
        },
        {
          name: 'read_memory',
          description: 'Read from memory',
          inputSchema: { type: 'object', properties: { key: { type: 'string' } } },
        },
      ],
    }),
    listResources: vi.fn().mockResolvedValue({
      resources: [
        {
          uri: 'memory://project/context',
          name: 'Project Context',
          description: 'Current project context',
          mimeType: 'application/json',
        },
      ],
    }),
    listPrompts: vi.fn().mockResolvedValue({
      prompts: [
        {
          name: 'summarize',
          description: 'Summarize content',
          arguments: [{ name: 'content', description: 'Content to summarize', required: true }],
        },
      ],
    }),
    callTool: vi.fn().mockResolvedValue({
      content: [{ type: 'text', text: 'Tool result' }],
      isError: false,
    }),
    readResource: vi.fn().mockResolvedValue({
      contents: [{ type: 'text', text: 'Resource content' }],
    }),
    getPrompt: vi.fn().mockResolvedValue({
      description: 'Summarize prompt',
      messages: [{ role: 'user', content: { type: 'text', text: 'Summarize this' } }],
    }),
  })),
}));

vi.mock('@modelcontextprotocol/sdk/client/stdio.js', () => ({
  StdioClientTransport: vi.fn().mockImplementation(() => ({})),
}));

describe('MCPClient', () => {
  let client: MCPClient;

  beforeEach(() => {
    client = new MCPClient();
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await client.disconnectAll();
  });

  describe('connect', () => {
    it('connects to an MCP server', async () => {
      const config: MCPServerConfig = {
        name: 'test-server',
        command: 'node',
        args: ['test-server.js'],
      };

      const info = await client.connect(config);

      expect(info.name).toBe('test-server');
      expect(info.status).toBe('connected');
      expect(info.tools.length).toBe(2);
      expect(info.resources.length).toBe(1);
      expect(info.prompts.length).toBe(1);
    });

    it('discovers tools from connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const tools = client.getTools();
      expect(tools).toHaveLength(2);
      expect(tools[0].name).toBe('test-server/write_memory');
      expect(tools[0].serverName).toBe('test-server');
      expect(tools[0].originalName).toBe('write_memory');
    });

    it('discovers resources from connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const resources = client.getResources();
      expect(resources).toHaveLength(1);
      expect(resources[0].uri).toBe('test-server/memory://project/context');
      expect(resources[0].serverName).toBe('test-server');
    });

    it('discovers prompts from connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const prompts = client.getPrompts();
      expect(prompts).toHaveLength(1);
      expect(prompts[0].name).toBe('test-server/summarize');
      expect(prompts[0].arguments?.[0].name).toBe('content');
    });

    it('throws error if server already connected', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      await expect(
        client.connect({
          name: 'test-server',
          command: 'node',
          args: ['test.js'],
        })
      ).rejects.toThrow('already connected');
    });

    it('emits connected event', async () => {
      const handler = vi.fn();
      client.on('connected', handler);

      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      expect(handler).toHaveBeenCalledWith('test-server', expect.any(Object));
    });

    it('emits toolsUpdated event', async () => {
      const handler = vi.fn();
      client.on('toolsUpdated', handler);

      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      expect(handler).toHaveBeenCalledWith(expect.any(Array));
    });
  });

  describe('disconnect', () => {
    it('disconnects from a server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      await client.disconnect('test-server');

      expect(client.isConnected('test-server')).toBe(false);
    });

    it('removes tools when disconnecting', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      expect(client.getTools().length).toBe(2);

      await client.disconnect('test-server');

      expect(client.getTools().length).toBe(0);
    });

    it('throws error if server not connected', async () => {
      await expect(client.disconnect('unknown-server')).rejects.toThrow('not connected');
    });

    it('emits disconnected event', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const handler = vi.fn();
      client.on('disconnected', handler);

      await client.disconnect('test-server');

      expect(handler).toHaveBeenCalledWith('test-server');
    });
  });

  describe('disconnectAll', () => {
    it('disconnects from all servers', async () => {
      await client.connect({
        name: 'server-1',
        command: 'node',
        args: ['test1.js'],
      });
      await client.connect({
        name: 'server-2',
        command: 'node',
        args: ['test2.js'],
      });

      expect(client.getConnectedServers().length).toBe(2);

      await client.disconnectAll();

      expect(client.getConnectedServers().length).toBe(0);
    });
  });

  describe('callTool', () => {
    it('calls a tool on a connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const result = await client.callTool('test-server/write_memory', {
        key: 'test-key',
        value: 'test-value',
      });

      expect(result.content).toHaveLength(1);
      expect(result.content[0].text).toBe('Tool result');
      expect(result.isError).toBe(false);
    });

    it('throws error if tool not found', async () => {
      await expect(client.callTool('unknown/tool', {})).rejects.toThrow('not found');
    });

    it('throws error if server not connected', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      // Disconnect
      await client.disconnect('test-server');

      // Try to call tool
      await expect(client.callTool('test-server/write_memory', {})).rejects.toThrow('not found');
    });
  });

  describe('readResource', () => {
    it('reads a resource from a connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const content = await client.readResource('test-server/memory://project/context');

      expect(content).toHaveLength(1);
      expect(content[0].text).toBe('Resource content');
    });

    it('throws error if resource not found', async () => {
      await expect(client.readResource('unknown/resource')).rejects.toThrow('not found');
    });
  });

  describe('getPrompt', () => {
    it('gets a prompt from a connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const prompt = await client.getPrompt('test-server/summarize', {
        content: 'Test content',
      });

      expect(prompt.description).toBe('Summarize prompt');
      expect(prompt.messages).toHaveLength(1);
    });

    it('throws error if prompt not found', async () => {
      await expect(client.getPrompt('unknown/prompt')).rejects.toThrow('not found');
    });
  });

  describe('getServerInfo', () => {
    it('returns server info for connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      const info = client.getServerInfo('test-server');

      expect(info).toBeDefined();
      expect(info?.name).toBe('test-server');
      expect(info?.status).toBe('connected');
    });

    it('returns undefined for unknown server', () => {
      const info = client.getServerInfo('unknown-server');
      expect(info).toBeUndefined();
    });
  });

  describe('getAllServerInfo', () => {
    it('returns info for all servers', async () => {
      await client.connect({
        name: 'server-1',
        command: 'node',
        args: ['test1.js'],
      });
      await client.connect({
        name: 'server-2',
        command: 'node',
        args: ['test2.js'],
      });

      const allInfo = client.getAllServerInfo();

      expect(allInfo).toHaveLength(2);
    });
  });

  describe('getToolsFromServer', () => {
    it('returns tools from specific server', async () => {
      await client.connect({
        name: 'server-1',
        command: 'node',
        args: ['test1.js'],
      });
      await client.connect({
        name: 'server-2',
        command: 'node',
        args: ['test2.js'],
      });

      const tools = client.getToolsFromServer('server-1');

      expect(tools).toHaveLength(2);
      expect(tools.every((t) => t.serverName === 'server-1')).toBe(true);
    });
  });

  describe('getResourcesFromServer', () => {
    it('returns resources from specific server', async () => {
      await client.connect({
        name: 'server-1',
        command: 'node',
        args: ['test1.js'],
      });
      await client.connect({
        name: 'server-2',
        command: 'node',
        args: ['test2.js'],
      });

      const resources = client.getResourcesFromServer('server-1');

      expect(resources).toHaveLength(1);
      expect(resources.every((r) => r.serverName === 'server-1')).toBe(true);
    });
  });

  describe('isConnected', () => {
    it('returns true for connected server', async () => {
      await client.connect({
        name: 'test-server',
        command: 'node',
        args: ['test.js'],
      });

      expect(client.isConnected('test-server')).toBe(true);
    });

    it('returns false for disconnected server', async () => {
      expect(client.isConnected('test-server')).toBe(false);
    });
  });

  describe('getConnectedServers', () => {
    it('returns list of connected server names', async () => {
      await client.connect({
        name: 'server-1',
        command: 'node',
        args: ['test1.js'],
      });
      await client.connect({
        name: 'server-2',
        command: 'node',
        args: ['test2.js'],
      });

      const servers = client.getConnectedServers();

      expect(servers).toEqual(['server-1', 'server-2']);
    });
  });
});

describe('MCPServerConfigSchema', () => {
  it('validates valid config', () => {
    const config = {
      name: 'test-server',
      command: 'node',
      args: ['test.js'],
    };

    const result = MCPServerConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
  });

  it('rejects empty name', () => {
    const config = {
      name: '',
      command: 'node',
    };

    const result = MCPServerConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('rejects empty command', () => {
    const config = {
      name: 'test',
      command: '',
    };

    const result = MCPServerConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('accepts optional fields', () => {
    const config = {
      name: 'test-server',
      command: 'node',
      args: ['test.js'],
      env: { NODE_ENV: 'test' },
      autoConnect: true,
    };

    const result = MCPServerConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.autoConnect).toBe(true);
    }
  });

  it('defaults autoConnect to false', () => {
    const config = {
      name: 'test-server',
      command: 'node',
    };

    const result = MCPServerConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.autoConnect).toBe(false);
    }
  });
});
