'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, Plus, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAgents } from '@/hooks/useAgents';
import { AgentCard } from '@/components/agents/agent-card';
import { CreateAgentModal } from '@/components/agents/create-agent-modal';
import { EditAgentModal } from '@/components/agents/edit-agent-modal';
import { DeleteAgentDialog } from '@/components/agents/delete-agent-dialog';
import type { Agent } from '@/lib/api';

export default function AgentsPage() {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useAgents();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editAgent, setEditAgent] = useState<Agent | null>(null);
  const [deleteAgent, setDeleteAgent] = useState<Agent | null>(null);

  const handleChat = (agent: Agent) => {
    router.push(`/chat?agent=${agent.id}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Agents</h1>
          <p className="text-muted-foreground mt-1">
            Manage your AI agents and their configurations
          </p>
        </div>
        <button
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Agent
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-6 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h3 className="font-semibold text-red-500 mb-1">
            Failed to load agents
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            {error?.message || 'An unexpected error occurred'}
          </p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && data?.agents.length === 0 && (
        <div className="bg-card border border-border rounded-lg p-12 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-primary/10 rounded-full">
              <Bot className="w-12 h-12 text-primary" />
            </div>
          </div>
          <h2 className="text-xl font-semibold mb-2">No agents yet</h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Create your first AI agent to get started. Agents can be configured
            with custom personas, tools, and system prompts.
          </p>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Agent
          </button>
        </div>
      )}

      {/* Agent Grid */}
      {!isLoading && !isError && data && data.agents.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {data.total} agent{data.total !== 1 ? 's' : ''}
            </p>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                onEdit={setEditAgent}
                onDelete={setDeleteAgent}
                onChat={handleChat}
              />
            ))}
          </div>
        </>
      )}

      {/* Modals */}
      <CreateAgentModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />

      <EditAgentModal
        agent={editAgent}
        open={editAgent !== null}
        onClose={() => setEditAgent(null)}
      />

      <DeleteAgentDialog
        agent={deleteAgent}
        open={deleteAgent !== null}
        onClose={() => setDeleteAgent(null)}
      />
    </div>
  );
}
