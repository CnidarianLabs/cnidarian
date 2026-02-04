import { Brain, Search } from 'lucide-react'

export default function MemoryPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Memory Browser</h1>
        <p className="text-muted-foreground mt-1">
          Search and manage agent memories
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search memories..."
          className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
          All
        </button>
        <button className="px-4 py-2 bg-card border border-border rounded-lg text-sm hover:bg-accent transition-colors">
          Short-term
        </button>
        <button className="px-4 py-2 bg-card border border-border rounded-lg text-sm hover:bg-accent transition-colors">
          Episodic
        </button>
        <button className="px-4 py-2 bg-card border border-border rounded-lg text-sm hover:bg-accent transition-colors">
          Semantic
        </button>
      </div>

      {/* Empty State */}
      <div className="bg-card border border-border rounded-lg p-12 text-center">
        <div className="flex justify-center mb-4">
          <div className="p-4 bg-primary/10 rounded-full">
            <Brain className="w-12 h-12 text-primary" />
          </div>
        </div>
        <h2 className="text-xl font-semibold mb-2">No memories found</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Agent memories will appear here as your agents interact and learn.
          Start a conversation with an agent to create memories.
        </p>
      </div>
    </div>
  )
}
