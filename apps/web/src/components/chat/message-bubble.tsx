'use client';

import { Bot, User, ChevronDown, ChevronRight, Wrench } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Message, ToolCall } from '@/lib/api';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const [expandedTools, setExpandedTools] = useState<Set<string>>(new Set());

  const toggleTool = (toolId: string) => {
    setExpandedTools((prev) => {
      const next = new Set(prev);
      if (next.has(toolId)) {
        next.delete(toolId);
      } else {
        next.add(toolId);
      }
      return next;
    });
  };

  return (
    <div
      className={cn(
        'flex gap-3 max-w-[85%]',
        isUser ? 'ml-auto flex-row-reverse' : ''
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
          isUser ? 'bg-primary/10' : 'bg-muted'
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-primary" />
        ) : (
          <Bot className="w-4 h-4 text-foreground" />
        )}
      </div>

      {/* Message Content */}
      <div className="space-y-2">
        <div
          className={cn(
            'rounded-2xl px-4 py-2',
            isUser
              ? 'bg-primary text-primary-foreground rounded-tr-sm'
              : 'bg-muted rounded-tl-sm'
          )}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Tool Calls */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="space-y-1">
            {message.toolCalls.map((tool) => (
              <ToolCallItem
                key={tool.id}
                tool={tool}
                expanded={expandedTools.has(tool.id)}
                onToggle={() => toggleTool(tool.id)}
              />
            ))}
          </div>
        )}

        {/* Timestamp */}
        <p
          className={cn(
            'text-xs text-muted-foreground',
            isUser ? 'text-right' : ''
          )}
        >
          {formatTime(message.createdAt)}
        </p>
      </div>
    </div>
  );
}

interface ToolCallItemProps {
  tool: ToolCall;
  expanded: boolean;
  onToggle: () => void;
}

function ToolCallItem({ tool, expanded, onToggle }: ToolCallItemProps) {
  return (
    <div className="bg-muted/50 border border-border rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-3 py-2 flex items-center gap-2 hover:bg-muted/80 transition-colors"
      >
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        )}
        <Wrench className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium">{tool.name}</span>
        <span
          className={cn(
            'ml-auto text-xs px-2 py-0.5 rounded-full',
            tool.status === 'success' && 'bg-green-500/10 text-green-500',
            tool.status === 'pending' && 'bg-yellow-500/10 text-yellow-500',
            tool.status === 'error' && 'bg-red-500/10 text-red-500'
          )}
        >
          {tool.status}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-2">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">
              Arguments
            </p>
            <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
              {JSON.stringify(tool.arguments, null, 2)}
            </pre>
          </div>

          {tool.result !== undefined && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">
                Result
              </p>
              <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
                {typeof tool.result === 'string'
                  ? tool.result
                  : JSON.stringify(tool.result, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString();
}
