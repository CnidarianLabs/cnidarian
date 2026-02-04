'use client';

import { useState } from 'react';
import {
  Server,
  Plug,
  Unplug,
  Trash2,
  ChevronDown,
  ChevronUp,
  Wrench,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MCPServerInfo, MCPServerStatus, MCPTool, MCPResource } from '@/lib/api';

interface MCPServerCardProps {
  server: MCPServerInfo;
  tools: MCPTool[];
  resources: MCPResource[];
  isLoadingTools: boolean;
  onConnect: (name: string) => void;
  onDisconnect: (name: string) => void;
  onRemove: (name: string) => void;
  isConnecting: boolean;
  isDisconnecting: boolean;
}

const statusColors: Record<MCPServerStatus, string> = {
  connected: 'bg-green-500',
  connecting: 'bg-yellow-500',
  disconnected: 'bg-gray-500',
  error: 'bg-red-500',
};

const statusLabels: Record<MCPServerStatus, string> = {
  connected: 'Connected',
  connecting: 'Connecting...',
  disconnected: 'Disconnected',
  error: 'Error',
};

export function MCPServerCard({
  server,
  tools,
  resources,
  isLoadingTools,
  onConnect,
  onDisconnect,
  onRemove,
  isConnecting,
  isDisconnecting,
}: MCPServerCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isConnected = server.status === 'connected';
  const isProcessing = isConnecting || isDisconnecting || server.status === 'connecting';

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Server className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold">{server.name}</h4>
              <p className="text-sm text-muted-foreground font-mono">
                {server.command} {server.args?.join(' ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Status indicator */}
            <div className="flex items-center gap-2 mr-2">
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  statusColors[server.status],
                  server.status === 'connecting' && 'animate-pulse'
                )}
              />
              <span className="text-sm text-muted-foreground">
                {statusLabels[server.status]}
              </span>
            </div>

            {/* Connect/Disconnect button */}
            {isConnected ? (
              <button
                onClick={() => onDisconnect(server.name)}
                disabled={isProcessing}
                className="p-2 rounded-md hover:bg-muted transition-colors text-orange-500 disabled:opacity-50"
                title="Disconnect"
              >
                <Unplug className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => onConnect(server.name)}
                disabled={isProcessing}
                className="p-2 rounded-md hover:bg-muted transition-colors text-green-500 disabled:opacity-50"
                title="Connect"
              >
                <Plug className="w-4 h-4" />
              </button>
            )}

            {/* Remove button */}
            <button
              onClick={() => onRemove(server.name)}
              disabled={isProcessing || isConnected}
              className="p-2 rounded-md hover:bg-muted transition-colors text-red-500 disabled:opacity-50"
              title={isConnected ? 'Disconnect before removing' : 'Remove'}
            >
              <Trash2 className="w-4 h-4" />
            </button>

            {/* Expand/Collapse button */}
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-2 rounded-md hover:bg-muted transition-colors"
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Counts */}
        <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Wrench className="w-4 h-4" />
            <span>{server.toolCount} tools</span>
          </div>
          <div className="flex items-center gap-1">
            <FileText className="w-4 h-4" />
            <span>{server.resourceCount} resources</span>
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t border-border p-4 bg-muted/50 space-y-4">
          {/* Environment Variables */}
          {server.env && Object.keys(server.env).length > 0 && (
            <div>
              <h5 className="text-sm font-medium mb-2">Environment Variables</h5>
              <div className="bg-card rounded border border-border p-2">
                {Object.entries(server.env).map(([key, value]) => (
                  <div key={key} className="font-mono text-xs">
                    <span className="text-primary">{key}</span>=
                    <span className="text-muted-foreground">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tools */}
          <div>
            <h5 className="text-sm font-medium mb-2">Available Tools</h5>
            {isLoadingTools ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : tools.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tools.map((tool) => (
                  <span
                    key={tool.name}
                    className="px-2 py-1 bg-card border border-border rounded text-xs"
                    title={tool.description}
                  >
                    {tool.name.split('/').pop()}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                {isConnected ? 'No tools available' : 'Connect to see tools'}
              </div>
            )}
          </div>

          {/* Resources */}
          <div>
            <h5 className="text-sm font-medium mb-2">Available Resources</h5>
            {isLoadingTools ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : resources.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {resources.map((resource) => (
                  <span
                    key={resource.uri}
                    className="px-2 py-1 bg-card border border-border rounded text-xs"
                    title={resource.description}
                  >
                    {resource.name}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                {isConnected ? 'No resources available' : 'Connect to see resources'}
              </div>
            )}
          </div>

          {/* Error message */}
          {server.error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded p-2">
              <p className="text-sm text-red-500">{server.error}</p>
            </div>
          )}

          {/* Last updated */}
          <div className="text-xs text-muted-foreground">
            Last updated: {new Date(server.lastUpdated).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}
