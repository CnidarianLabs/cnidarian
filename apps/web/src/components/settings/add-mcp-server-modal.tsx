'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Plus, X } from 'lucide-react';
import type { MCPServerConfig } from '@/lib/api';

interface AddMCPServerModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (config: MCPServerConfig) => void;
  isLoading: boolean;
}

// Pre-configured templates for common MCP servers
const SERVER_TEMPLATES: MCPServerConfig[] = [
  {
    name: 'memory-bank',
    command: 'npx',
    args: ['-y', '@anthropic/memory-bank-mcp'],
    env: { MEMORY_BANK_PATH: './.memory-bank' },
    autoConnect: true,
  },
  {
    name: 'filesystem',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem'],
    env: {},
    autoConnect: false,
  },
  {
    name: 'github',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: { GITHUB_TOKEN: '' },
    autoConnect: false,
  },
];

export function AddMCPServerModal({
  open,
  onClose,
  onAdd,
  isLoading,
}: AddMCPServerModalProps) {
  const [name, setName] = useState('');
  const [command, setCommand] = useState('npx');
  const [args, setArgs] = useState('');
  const [envPairs, setEnvPairs] = useState<{ key: string; value: string }[]>([]);
  const [autoConnect, setAutoConnect] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setName('');
    setCommand('npx');
    setArgs('');
    setEnvPairs([]);
    setAutoConnect(false);
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleTemplateSelect = (template: MCPServerConfig) => {
    setName(template.name);
    setCommand(template.command);
    setArgs(template.args?.join(' ') || '');
    setEnvPairs(
      Object.entries(template.env || {}).map(([key, value]) => ({ key, value }))
    );
    setAutoConnect(template.autoConnect || false);
  };

  const addEnvPair = () => {
    setEnvPairs([...envPairs, { key: '', value: '' }]);
  };

  const removeEnvPair = (index: number) => {
    setEnvPairs(envPairs.filter((_, i) => i !== index));
  };

  const updateEnvPair = (
    index: number,
    field: 'key' | 'value',
    value: string
  ) => {
    const updated = [...envPairs];
    updated[index][field] = value;
    setEnvPairs(updated);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Name is required';
    } else if (!/^[a-z0-9-]+$/.test(name)) {
      newErrors.name = 'Name must be lowercase alphanumeric with hyphens';
    }

    if (!command.trim()) {
      newErrors.command = 'Command is required';
    }

    // Check for duplicate env keys
    const keys = envPairs.map((p) => p.key).filter((k) => k.trim());
    const uniqueKeys = new Set(keys);
    if (keys.length !== uniqueKeys.size) {
      newErrors.env = 'Duplicate environment variable keys';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    const env: Record<string, string> = {};
    envPairs.forEach((pair) => {
      if (pair.key.trim()) {
        env[pair.key.trim()] = pair.value;
      }
    });

    const config: MCPServerConfig = {
      name: name.trim(),
      command: command.trim(),
      args: args.trim() ? args.trim().split(/\s+/) : [],
      env: Object.keys(env).length > 0 ? env : undefined,
      autoConnect,
    };

    onAdd(config);
  };

  return (
    <Modal open={open} onClose={handleClose} title="Add MCP Server" className="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Templates */}
        <div>
          <label className="block text-sm font-medium mb-2">Quick Templates</label>
          <div className="flex flex-wrap gap-2">
            {SERVER_TEMPLATES.map((template) => (
              <button
                key={template.name}
                type="button"
                onClick={() => handleTemplateSelect(template)}
                className="px-3 py-1 text-sm bg-muted hover:bg-muted/80 rounded-full transition-colors"
              >
                {template.name}
              </button>
            ))}
          </div>
        </div>

        <hr className="border-border" />

        {/* Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-1">
            Server Name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="my-mcp-server"
            className={`w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
              errors.name ? 'border-red-500' : 'border-border'
            }`}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-500">{errors.name}</p>
          )}
        </div>

        {/* Command */}
        <div>
          <label htmlFor="command" className="block text-sm font-medium mb-1">
            Command
          </label>
          <input
            id="command"
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="npx"
            className={`w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary ${
              errors.command ? 'border-red-500' : 'border-border'
            }`}
          />
          {errors.command && (
            <p className="mt-1 text-sm text-red-500">{errors.command}</p>
          )}
        </div>

        {/* Arguments */}
        <div>
          <label htmlFor="args" className="block text-sm font-medium mb-1">
            Arguments (space-separated)
          </label>
          <input
            id="args"
            type="text"
            value={args}
            onChange={(e) => setArgs(e.target.value)}
            placeholder="-y @anthropic/memory-bank-mcp"
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Environment Variables */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Environment Variables</label>
            <button
              type="button"
              onClick={addEnvPair}
              className="flex items-center gap-1 text-sm text-primary hover:text-primary/80"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
          {errors.env && (
            <p className="mb-2 text-sm text-red-500">{errors.env}</p>
          )}
          <div className="space-y-2">
            {envPairs.map((pair, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={pair.key}
                  onChange={(e) => updateEnvPair(index, 'key', e.target.value)}
                  placeholder="KEY"
                  className="flex-1 px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                />
                <input
                  type="text"
                  value={pair.value}
                  onChange={(e) => updateEnvPair(index, 'value', e.target.value)}
                  placeholder="value"
                  className="flex-1 px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeEnvPair(index)}
                  className="p-2 text-red-500 hover:bg-muted rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            {envPairs.length === 0 && (
              <p className="text-sm text-muted-foreground">No environment variables</p>
            )}
          </div>
        </div>

        {/* Auto Connect */}
        <div className="flex items-center gap-2">
          <input
            id="autoConnect"
            type="checkbox"
            checked={autoConnect}
            onChange={(e) => setAutoConnect(e.target.checked)}
            className="w-4 h-4 rounded border-border"
          />
          <label htmlFor="autoConnect" className="text-sm">
            Auto-connect on startup
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Adding...' : 'Add Server'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
