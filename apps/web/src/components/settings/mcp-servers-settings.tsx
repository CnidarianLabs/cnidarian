'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Server, Plus, RefreshCw } from 'lucide-react';
import { mcpServersApi, queryKeys, type MCPServerConfig } from '@/lib/api';
import { MCPServerCard } from './mcp-server-card';
import { AddMCPServerModal } from './add-mcp-server-modal';

export function MCPServersSettings() {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);

  // Fetch servers
  const {
    data: serversData,
    isLoading: isLoadingServers,
    refetch: refetchServers,
  } = useQuery({
    queryKey: queryKeys.mcpServers.lists(),
    queryFn: () => mcpServersApi.list(),
  });

  // Add server mutation
  const addServerMutation = useMutation({
    mutationFn: (config: MCPServerConfig) => mcpServersApi.create(config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mcpServers.all });
      setShowAddModal(false);
    },
  });

  // Remove server mutation
  const removeServerMutation = useMutation({
    mutationFn: (name: string) => mcpServersApi.delete(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mcpServers.all });
    },
  });

  // Connect mutation
  const connectMutation = useMutation({
    mutationFn: (name: string) => mcpServersApi.connect(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mcpServers.all });
    },
  });

  // Disconnect mutation
  const disconnectMutation = useMutation({
    mutationFn: (name: string) => mcpServersApi.disconnect(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mcpServers.all });
    },
  });

  const servers = serversData?.servers || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Server className="w-5 h-5" />
            MCP Servers
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Connect Model Context Protocol servers to extend agent capabilities
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetchServers()}
            disabled={isLoadingServers}
            className="p-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingServers ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Server
          </button>
        </div>
      </div>

      {/* Server List */}
      <div className="space-y-4">
        {isLoadingServers ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-24 bg-muted animate-pulse rounded-lg"
              />
            ))}
          </div>
        ) : servers.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-lg">
            <Server className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">No MCP servers configured</h3>
            <p className="text-muted-foreground mb-4">
              Add an MCP server to extend your agents with new tools and resources
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Your First Server
            </button>
          </div>
        ) : (
          servers.map((server) => (
            <MCPServerCardWrapper
              key={server.name}
              server={server}
              onConnect={(name) => connectMutation.mutate(name)}
              onDisconnect={(name) => disconnectMutation.mutate(name)}
              onRemove={(name) => removeServerMutation.mutate(name)}
              isConnecting={connectMutation.isPending && connectMutation.variables === server.name}
              isDisconnecting={disconnectMutation.isPending && disconnectMutation.variables === server.name}
            />
          ))
        )}
      </div>

      {/* Error Messages */}
      {addServerMutation.isError && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-sm text-red-500">
            Failed to add server: {(addServerMutation.error as Error).message}
          </p>
        </div>
      )}

      {removeServerMutation.isError && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-sm text-red-500">
            Failed to remove server: {(removeServerMutation.error as Error).message}
          </p>
        </div>
      )}

      {/* Add Server Modal */}
      <AddMCPServerModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={(config) => addServerMutation.mutate(config)}
        isLoading={addServerMutation.isPending}
      />
    </div>
  );
}

// Wrapper component to fetch tools/resources for each server
function MCPServerCardWrapper({
  server,
  onConnect,
  onDisconnect,
  onRemove,
  isConnecting,
  isDisconnecting,
}: {
  server: Parameters<typeof MCPServerCard>[0]['server'];
  onConnect: (name: string) => void;
  onDisconnect: (name: string) => void;
  onRemove: (name: string) => void;
  isConnecting: boolean;
  isDisconnecting: boolean;
}) {
  // Fetch tools when connected
  const { data: toolsData, isLoading: isLoadingTools } = useQuery({
    queryKey: queryKeys.mcpServers.tools(server.name),
    queryFn: () => mcpServersApi.getTools(server.name),
    enabled: server.status === 'connected',
  });

  // Fetch resources when connected
  const { data: resourcesData } = useQuery({
    queryKey: queryKeys.mcpServers.resources(server.name),
    queryFn: () => mcpServersApi.getResources(server.name),
    enabled: server.status === 'connected',
  });

  return (
    <MCPServerCard
      server={server}
      tools={toolsData?.tools || []}
      resources={resourcesData?.resources || []}
      isLoadingTools={isLoadingTools}
      onConnect={onConnect}
      onDisconnect={onDisconnect}
      onRemove={onRemove}
      isConnecting={isConnecting}
      isDisconnecting={isDisconnecting}
    />
  );
}
