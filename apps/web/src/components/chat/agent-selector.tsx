'use client';

import { Bot, ChevronDown, Check } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { Agent } from '@/lib/api';

interface AgentSelectorProps {
  agents: Agent[];
  selectedId: string | null;
  onSelect: (agent: Agent) => void;
  isLoading?: boolean;
}

export function AgentSelector({
  agents,
  selectedId,
  onSelect,
  isLoading,
}: AgentSelectorProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedAgent = agents.find((a) => a.id === selectedId);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        disabled={isLoading}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-lg border border-border',
          'hover:bg-muted transition-colors',
          'disabled:opacity-50 disabled:cursor-not-allowed'
        )}
      >
        <div className="p-1 bg-primary/10 rounded">
          <Bot className="w-4 h-4 text-primary" />
        </div>
        <span className="font-medium">
          {selectedAgent?.name || 'Select an agent'}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-muted-foreground transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-popover border border-border rounded-lg shadow-lg z-50">
          <div className="p-1">
            {agents.length === 0 && (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                No agents available
              </p>
            )}

            {agents.map((agent) => (
              <button
                key={agent.id}
                onClick={() => {
                  onSelect(agent);
                  setOpen(false);
                }}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 rounded-md text-left',
                  'hover:bg-muted transition-colors',
                  selectedId === agent.id && 'bg-primary/10'
                )}
              >
                <div className="p-1 bg-primary/10 rounded">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{agent.name}</p>
                  {agent.persona && (
                    <p className="text-xs text-muted-foreground truncate">
                      {agent.persona}
                    </p>
                  )}
                </div>
                {selectedId === agent.id && (
                  <Check className="w-4 h-4 text-primary" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
