import { Bot, Brain, MessageSquare, Activity } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ComponentType<{ className?: string }>
  description?: string
}

function StatCard({ title, value, icon: Icon, description }: StatCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-primary/10 rounded-lg">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-semibold">{value}</p>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome to Cnidarian - Your AI Agent Management Platform
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Agents"
          value={0}
          icon={Bot}
          description="Create your first agent"
        />
        <StatCard
          title="Active Sessions"
          value={0}
          icon={Activity}
          description="No active sessions"
        />
        <StatCard
          title="Messages Today"
          value={0}
          icon={MessageSquare}
          description="Start a conversation"
        />
        <StatCard
          title="Memories Stored"
          value={0}
          icon={Brain}
          description="Memories will accumulate"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <a
              href="/agents"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors"
            >
              <Bot className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium">Create New Agent</p>
                <p className="text-sm text-muted-foreground">
                  Set up a new AI agent with custom configuration
                </p>
              </div>
            </a>
            <a
              href="/memory"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors"
            >
              <Brain className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium">Browse Memories</p>
                <p className="text-sm text-muted-foreground">
                  Search and manage agent memories
                </p>
              </div>
            </a>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            <p>No recent activity</p>
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">System Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>API Server</span>
            <span className="text-muted-foreground text-sm ml-auto">Healthy</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span>Database</span>
            <span className="text-muted-foreground text-sm ml-auto">Not connected</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span>LLM Provider</span>
            <span className="text-muted-foreground text-sm ml-auto">Not configured</span>
          </div>
        </div>
      </div>
    </div>
  )
}
