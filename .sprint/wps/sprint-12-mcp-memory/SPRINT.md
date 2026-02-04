# Sprint 12: MCP Integration & Memory Enhancement

**Duration**: Week 12
**Goal**: Connect Model Context Protocol servers for enhanced memory and tools

---

## Sprint Overview

| Metric | Value |
|--------|-------|
| Total Points | 15 |
| Completed | 15 |
| Remaining | 0 |
| Status | **COMPLETE** |

---

## Stories

### MCP Integration (Gap 7)

| ID | Title | Points | Tests | Status |
|----|-------|--------|-------|--------|
| US-12-001 | MCP Client Setup | 5 | 32 | **DONE** |
| US-12-002 | Memory Bank MCP | 5 | 29 | **DONE** |
| US-12-003 | MCP Configuration UI | 5 | 26 | **DONE** |
| **Subtotal** | | **15** | | |

---

## Definition of Done

### US-12-001: MCP Client Setup
- [x] MCP SDK integrated
- [x] Server discovery from config
- [x] Tool registration from MCP servers
- [x] Resource access from MCP servers
- [x] Connection lifecycle management
- [x] Tests written and passing (32 tests)

### US-12-002: Memory Bank MCP
- [x] memory-bank-mcp server configured
- [x] Project-level memory persistence
- [x] Cross-session context retention
- [x] Memory search via MCP tools
- [x] Integration with existing memory package
- [x] Tests written and passing (29 tests)

### US-12-003: MCP Configuration UI
- [x] List connected MCP servers
- [x] Add/remove MCP servers
- [x] View available tools per server
- [x] View available resources per server
- [x] Connection status indicators
- [x] Tests written and passing (26 tests)

---

## Technical Architecture

### MCP Client

```typescript
// packages/orchestrator/src/mcp/client.ts
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export interface MCPServerConfig {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export class MCPClient {
  private clients: Map<string, Client> = new Map();
  private tools: Map<string, ToolDefinition> = new Map();
  private resources: Map<string, ResourceDefinition> = new Map();

  async connect(config: MCPServerConfig): Promise<void> {
    const transport = new StdioClientTransport({
      command: config.command,
      args: config.args,
      env: config.env,
    });

    const client = new Client({
      name: 'cnidarian-orchestrator',
      version: '1.0.0',
    }, {
      capabilities: {
        tools: {},
        resources: {},
      },
    });

    await client.connect(transport);

    // Discover tools
    const toolsResult = await client.listTools();
    for (const tool of toolsResult.tools) {
      this.tools.set(`${config.name}/${tool.name}`, {
        name: `${config.name}/${tool.name}`,
        description: tool.description,
        schema: tool.inputSchema,
        execute: async (args) => {
          const result = await client.callTool({
            name: tool.name,
            arguments: args,
          });
          return result.content;
        },
      });
    }

    // Discover resources
    const resourcesResult = await client.listResources();
    for (const resource of resourcesResult.resources) {
      this.resources.set(`${config.name}/${resource.uri}`, {
        uri: resource.uri,
        name: resource.name,
        description: resource.description,
        mimeType: resource.mimeType,
      });
    }

    this.clients.set(config.name, client);
  }

  async disconnect(name: string): Promise<void> {
    const client = this.clients.get(name);
    if (client) {
      await client.close();
      this.clients.delete(name);

      // Remove tools/resources from this server
      for (const key of this.tools.keys()) {
        if (key.startsWith(`${name}/`)) {
          this.tools.delete(key);
        }
      }
    }
  }

  getTools(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  getResources(): ResourceDefinition[] {
    return Array.from(this.resources.values());
  }

  async readResource(uri: string): Promise<string> {
    const [serverName] = uri.split('/');
    const client = this.clients.get(serverName);
    if (!client) throw new Error(`Server ${serverName} not connected`);

    const result = await client.readResource({ uri });
    return result.contents[0].text || '';
  }
}
```

### Memory Bank Integration

```typescript
// packages/orchestrator/src/mcp/memory-bank.ts
export const memoryBankConfig: MCPServerConfig = {
  name: 'memory-bank',
  command: 'npx',
  args: ['-y', '@anthropic/memory-bank-mcp'],
  env: {
    MEMORY_BANK_PATH: process.env.MEMORY_BANK_PATH || './memory-bank',
  },
};

// Memory bank provides these tools:
// - read_memory: Read from memory bank
// - write_memory: Write to memory bank
// - search_memory: Search memory by query
// - list_memories: List all memories

export async function setupMemoryBank(
  mcpClient: MCPClient,
  projectPath: string
): Promise<void> {
  await mcpClient.connect({
    ...memoryBankConfig,
    env: {
      ...memoryBankConfig.env,
      MEMORY_BANK_PATH: path.join(projectPath, '.memory-bank'),
    },
  });
}

// Bridge to existing memory package
export async function syncMemoryToMCP(
  memoryClient: MemoryClient,
  mcpClient: MCPClient,
  agentId: string
): Promise<void> {
  // Get recent memories from database
  const memories = await memoryClient.search({
    agentId,
    limit: 100,
    tier: 'semantic',
  });

  // Write to memory bank
  for (const memory of memories) {
    await mcpClient.callTool('memory-bank/write_memory', {
      key: memory.id,
      value: memory.content,
      metadata: memory.metadata,
    });
  }
}
```

### MCP Configuration UI

```typescript
// apps/web/src/components/settings/MCPServers.tsx
export function MCPServersSettings() {
  const { data: servers, isLoading } = useMCPServers();
  const addServer = useAddMCPServer();
  const removeServer = useRemoveMCPServer();
  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>MCP Servers</CardTitle>
        <CardDescription>
          Connect Model Context Protocol servers to extend agent capabilities
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-20" />
        ) : (
          <div className="space-y-4">
            {servers?.map((server) => (
              <MCPServerCard
                key={server.name}
                server={server}
                onRemove={() => removeServer.mutate(server.name)}
              />
            ))}

            {servers?.length === 0 && (
              <EmptyState
                title="No MCP servers connected"
                description="Add an MCP server to extend your agent's capabilities"
              />
            )}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={() => setShowAddModal(true)}>
          Add MCP Server
        </Button>
      </CardFooter>

      <AddMCPServerModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={(config) => {
          addServer.mutate(config);
          setShowAddModal(false);
        }}
      />
    </Card>
  );
}

function MCPServerCard({ server, onRemove }: MCPServerCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <StatusIndicator status={server.status} />
          <div>
            <h4 className="font-medium">{server.name}</h4>
            <p className="text-sm text-muted-foreground">
              {server.tools.length} tools, {server.resources.length} resources
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Hide' : 'Show'} Details
          </Button>
          <Button variant="ghost" size="sm" onClick={onRemove}>
            Remove
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4">
          <div>
            <h5 className="text-sm font-medium mb-2">Available Tools</h5>
            <div className="flex flex-wrap gap-2">
              {server.tools.map((tool) => (
                <Badge key={tool.name} variant="secondary">
                  {tool.name}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <h5 className="text-sm font-medium mb-2">Available Resources</h5>
            <div className="flex flex-wrap gap-2">
              {server.resources.map((resource) => (
                <Badge key={resource.uri} variant="outline">
                  {resource.name}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

### Orchestrator Integration

```typescript
// packages/orchestrator/src/graph/base.ts
export function createAgentGraph(options: AgentGraphOptions) {
  const { mcpClient, toolRegistry } = options;

  // Register MCP tools with orchestrator
  if (mcpClient) {
    const mcpTools = mcpClient.getTools();
    for (const tool of mcpTools) {
      toolRegistry.register(tool);
    }
  }

  // Rest of graph creation...
}
```

---

## Dependencies

```bash
# MCP SDK
pnpm --filter @cnidarian/orchestrator add @modelcontextprotocol/sdk

# Memory bank server (installed at runtime)
# npx -y @anthropic/memory-bank-mcp
```

---

## Popular MCP Servers

| Server | Purpose |
|--------|---------|
| memory-bank-mcp | Project memory persistence |
| filesystem-mcp | File operations |
| github-mcp | GitHub API access |
| postgres-mcp | Database queries |
| puppeteer-mcp | Browser automation |
| slack-mcp | Slack integration |
| google-drive-mcp | Google Drive access |

---

## References

- Tech Debt: `.sprint/TECH_DEBT.md` (Gap 7)
- MCP specification: https://modelcontextprotocol.io
- Existing memory package: `packages/memory/`

---

## Blockers

- MCP SDK stability
- Server availability

---

## Notes

- Start with memory-bank-mcp as first integration
- Other MCP servers can be added later
- Bridge existing memory package to MCP
- Configuration UI helps non-technical users
