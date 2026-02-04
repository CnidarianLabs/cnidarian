'use client';

import { Bot, MoreVertical, Edit, Trash2, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Agent, AgentStatus } from '@/lib/api';

interface AgentCardProps {
  agent: Agent;
  onEdit: (agent: Agent) => void;
  onDelete: (agent: Agent) => void;
  onChat: (agent: Agent) => void;
}

const statusColors: Record<AgentStatus, string> = {
  active: 'bg-green-500',
  idle: 'bg-yellow-500',
  error: 'bg-red-500',
  disabled: 'bg-gray-500',
};

const statusLabels: Record<AgentStatus, string> = {
  active: 'Active',
  idle: 'Idle',
  error: 'Error',
  disabled: 'Disabled',
};

export function AgentCard({ agent, onEdit, onDelete, onChat }: AgentCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="bg-card border border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Bot className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">{agent.name}</h3>
            {agent.persona && (
              <p className="text-sm text-muted-foreground">{agent.persona}</p>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <MoreVertical className="w-5 h-5 text-muted-foreground" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-8 z-20 bg-popover border border-border rounded-lg shadow-lg py-1 min-w-[140px]">
                <button
                  onClick={() => {
                    onChat(agent);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Chat
                </button>
                <button
                  onClick={() => {
                    onEdit(agent);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => {
                    onDelete(agent);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-red-500 hover:bg-muted flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'w-2 h-2 rounded-full',
              statusColors[agent.status]
            )}
          />
          <span className="text-sm text-muted-foreground">
            {statusLabels[agent.status]}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {agent.model}
        </span>
      </div>

      {agent.tools.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {agent.tools.slice(0, 3).map((tool) => (
            <span
              key={tool}
              className="px-2 py-0.5 bg-muted text-xs rounded-full"
            >
              {tool}
            </span>
          ))}
          {agent.tools.length > 3 && (
            <span className="px-2 py-0.5 text-xs text-muted-foreground">
              +{agent.tools.length - 3} more
            </span>
          )}
        </div>
      )}

      <button
        onClick={() => onChat(agent)}
        className="mt-4 w-full py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
      >
        Start Chat
      </button>
    </div>
  );
}
