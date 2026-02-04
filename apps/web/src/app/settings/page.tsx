'use client'

import { Key, Database, Bot, Shield, Server } from 'lucide-react'
import { MCPServersSettings } from '@/components/settings'

interface SettingsSectionProps {
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}

function SettingsSection({
  title,
  description,
  icon: Icon,
  children,
}: SettingsSectionProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-start gap-4 mb-4">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure your Cnidarian instance
        </p>
      </div>

      {/* API Keys */}
      <SettingsSection
        title="API Keys"
        description="Manage your LLM provider API keys"
        icon={Key}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-accent/50 rounded-lg">
            <div>
              <p className="font-medium">OpenAI</p>
              <p className="text-sm text-muted-foreground">Not configured</p>
            </div>
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90 transition-colors">
              Add Key
            </button>
          </div>
          <div className="flex items-center justify-between p-4 bg-accent/50 rounded-lg">
            <div>
              <p className="font-medium">Anthropic</p>
              <p className="text-sm text-muted-foreground">Not configured</p>
            </div>
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90 transition-colors">
              Add Key
            </button>
          </div>
          <div className="flex items-center justify-between p-4 bg-accent/50 rounded-lg">
            <div>
              <p className="font-medium">Ollama</p>
              <p className="text-sm text-muted-foreground">http://localhost:11434</p>
            </div>
            <button className="px-4 py-2 border border-border rounded-lg text-sm hover:bg-accent transition-colors">
              Configure
            </button>
          </div>
        </div>
      </SettingsSection>

      {/* MCP Servers */}
      <SettingsSection
        title="MCP Servers"
        description="Connect Model Context Protocol servers to extend capabilities"
        icon={Server}
      >
        <MCPServersSettings />
      </SettingsSection>

      {/* Database */}
      <SettingsSection
        title="Database"
        description="PostgreSQL connection settings"
        icon={Database}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Host</label>
              <input
                type="text"
                placeholder="localhost"
                className="w-full px-4 py-2 bg-accent/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Port</label>
              <input
                type="text"
                placeholder="5432"
                className="w-full px-4 py-2 bg-accent/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Database Name</label>
            <input
              type="text"
              placeholder="cnidarian"
              className="w-full px-4 py-2 bg-accent/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90 transition-colors">
            Test Connection
          </button>
        </div>
      </SettingsSection>

      {/* Default Agent Settings */}
      <SettingsSection
        title="Default Agent Settings"
        description="Default configuration for new agents"
        icon={Bot}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Default Model</label>
            <select className="w-full px-4 py-2 bg-accent/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
              <option>qwen2.5:72b (Ollama)</option>
              <option>gpt-4-turbo (OpenAI)</option>
              <option>claude-3-opus (Anthropic)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Temperature</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              defaultValue="0.7"
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Precise (0)</span>
              <span>Creative (1)</span>
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Security */}
      <SettingsSection
        title="Security"
        description="Authentication and access control"
        icon={Shield}
      >
        <div className="text-muted-foreground">
          <p>Authentication settings will be available in a future update.</p>
        </div>
      </SettingsSection>
    </div>
  )
}
