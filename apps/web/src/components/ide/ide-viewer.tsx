'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useWorkspace, useWorkspaces } from '@/hooks/useWorkspace';
import type { Workspace, WorkspaceFile } from '@/hooks/useWorkspace';
import {
  Loader2,
  RefreshCw,
  FolderOpen,
  File,
  FileCode,
  FolderClosed,
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

export interface IDEViewerProps {
  /** Agent ID owning the workspace */
  agentId: string;
  /** Optional workspace ID (will show workspace selector if not provided) */
  workspaceId?: string;
  /** Height of the viewer (default 700px) */
  height?: number | string;
  /** Show file tree sidebar */
  showFileTree?: boolean;
  /** Show workspace selector header */
  showHeader?: boolean;
  /** Callback when workspace changes */
  onWorkspaceChange?: (workspaceId: string) => void;
  /** Callback when workspace is ready */
  onReady?: (url: string) => void;
}

// ============================================================================
// Status Badge Component
// ============================================================================

interface StatusBadgeProps {
  status: Workspace['status'];
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config = {
    creating: {
      icon: Clock,
      color: 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/20',
      label: 'Creating',
    },
    active: {
      icon: CheckCircle2,
      color: 'text-green-500 bg-green-50 dark:bg-green-900/20',
      label: 'Active',
    },
    stopped: {
      icon: AlertCircle,
      color: 'text-gray-500 bg-gray-50 dark:bg-gray-900/20',
      label: 'Stopped',
    },
    error: {
      icon: AlertCircle,
      color: 'text-red-500 bg-red-50 dark:bg-red-900/20',
      label: 'Error',
    },
  };

  const { icon: Icon, color, label } = config[status];

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full ${color}`}>
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

// ============================================================================
// Workspace Selector Component
// ============================================================================

interface WorkspaceSelectorProps {
  agentId: string;
  selectedId: string | null;
  onSelect: (workspace: Workspace) => void;
  onCreate: () => void;
}

function WorkspaceSelector({
  agentId,
  selectedId,
  onSelect,
  onCreate,
}: WorkspaceSelectorProps) {
  const { workspaces, loading, error, refresh } = useWorkspaces(agentId);

  if (loading && workspaces.length === 0) {
    return (
      <div className="flex items-center justify-center p-4">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 p-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <FolderOpen className="w-4 h-4 text-gray-500" />
      <select
        value={selectedId || ''}
        onChange={(e) => {
          const ws = workspaces.find((w) => w.id === e.target.value);
          if (ws) onSelect(ws);
        }}
        className="flex-1 px-2 py-1 text-sm bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">Select workspace...</option>
        {workspaces.map((ws) => (
          <option key={ws.id} value={ws.id}>
            {ws.name} ({ws.status})
          </option>
        ))}
      </select>
      <button
        onClick={onCreate}
        className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded"
        title="Create new workspace"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        onClick={refresh}
        disabled={loading}
        className="p-1.5 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50"
        title="Refresh workspaces"
      >
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      </button>
      {error && (
        <span className="text-xs text-red-500" title={error}>
          <AlertCircle className="w-4 h-4" />
        </span>
      )}
    </div>
  );
}

// ============================================================================
// File Tree Component
// ============================================================================

interface FileTreeProps {
  workspaceId: string;
  onFileSelect?: (file: WorkspaceFile) => void;
}

function FileTree({ workspaceId, onFileSelect }: FileTreeProps) {
  const { files, currentDirectory, loading, listFiles, navigateToDirectory } =
    useWorkspace(workspaceId);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set(['.']));

  useEffect(() => {
    if (workspaceId) {
      listFiles();
    }
  }, [workspaceId, listFiles]);

  const toggleDirectory = (dir: string) => {
    setExpandedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dir)) {
        next.delete(dir);
      } else {
        next.add(dir);
        // Navigate to directory to load its contents
        navigateToDirectory(dir);
      }
      return next;
    });
  };

  const getFileIcon = (file: WorkspaceFile) => {
    if (file.isDirectory) {
      return expandedDirs.has(file.path) ? (
        <FolderOpen className="w-4 h-4 text-yellow-500" />
      ) : (
        <FolderClosed className="w-4 h-4 text-yellow-500" />
      );
    }

    // File extension icons
    const ext = file.name.split('.').pop()?.toLowerCase();
    const codeExtensions = ['ts', 'tsx', 'js', 'jsx', 'py', 'go', 'rs', 'java'];

    if (codeExtensions.includes(ext || '')) {
      return <FileCode className="w-4 h-4 text-blue-500" />;
    }

    return <File className="w-4 h-4 text-gray-500" />;
  };

  if (loading && files.length === 0) {
    return (
      <div className="flex items-center justify-center p-4">
        <Loader2 className="w-4 h-4 animate-spin" />
      </div>
    );
  }

  return (
    <div className="text-sm">
      <div className="px-2 py-1 text-xs font-medium text-gray-500 uppercase">
        {currentDirectory === '.' ? 'Files' : currentDirectory}
      </div>
      <ul className="space-y-0.5">
        {files.map((file) => (
          <li key={file.path}>
            <button
              onClick={() => {
                if (file.isDirectory) {
                  toggleDirectory(file.path);
                } else {
                  onFileSelect?.(file);
                }
              }}
              className="w-full flex items-center gap-2 px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-left"
            >
              {file.isDirectory && (
                <span className="w-3">
                  {expandedDirs.has(file.path) ? (
                    <ChevronDown className="w-3 h-3" />
                  ) : (
                    <ChevronRight className="w-3 h-3" />
                  )}
                </span>
              )}
              {!file.isDirectory && <span className="w-3" />}
              {getFileIcon(file)}
              <span className="truncate">{file.name}</span>
              {!file.isDirectory && (
                <span className="ml-auto text-xs text-gray-400">
                  {formatFileSize(file.size)}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {files.length === 0 && (
        <div className="px-2 py-4 text-center text-gray-400 text-xs">
          No files found
        </div>
      )}
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// ============================================================================
// Code Server Frame Component
// ============================================================================

interface CodeServerFrameProps {
  url: string | null;
  loading: boolean;
  error: string | null;
  workspace: Workspace | null;
  onRefreshUrl: () => void;
}

function CodeServerFrame({
  url,
  loading,
  error,
  workspace,
  onRefreshUrl,
}: CodeServerFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Show loading while workspace is creating
  if (workspace?.status === 'creating') {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <Loader2 className="w-12 h-12 animate-spin mb-4 text-indigo-600" />
        <p className="text-lg font-medium">Creating workspace...</p>
        <p className="text-sm mt-2">This may take a moment</p>
      </div>
    );
  }

  // Show error
  if (error && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <AlertCircle className="w-12 h-12 mb-4 text-red-500" />
        <p className="text-lg font-medium">Failed to load IDE</p>
        <p className="text-sm mt-2 text-red-500">{error}</p>
        <button
          onClick={onRefreshUrl}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Show waiting state while URL is being fetched
  if (!url || loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p className="text-sm">Loading code-server...</p>
      </div>
    );
  }

  // Show workspace selector prompt
  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <FolderOpen className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">No workspace selected</p>
        <p className="text-sm mt-2">Create or select a workspace to start coding</p>
      </div>
    );
  }

  // Render code-server iframe
  return (
    <iframe
      ref={iframeRef}
      src={url}
      className="w-full h-full border-0"
      allow="clipboard-read; clipboard-write"
      title={`VS Code - ${workspace.name}`}
      sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-modals"
    />
  );
}

// ============================================================================
// Create Workspace Modal Component
// ============================================================================

interface CreateWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
  loading: boolean;
}

function CreateWorkspaceModal({
  isOpen,
  onClose,
  onCreate,
  loading,
}: CreateWorkspaceModalProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(name || undefined as any);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-4">Create New Workspace</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              Workspace Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-project (optional)"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-gray-900"
            />
            <p className="text-xs text-gray-500 mt-1">
              Leave empty for auto-generated name
            </p>
          </div>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// Workspace Info Bar Component
// ============================================================================

interface WorkspaceInfoBarProps {
  workspace: Workspace;
  onOpenExternal: () => void;
  onDelete: () => void;
}

function WorkspaceInfoBar({ workspace, onOpenExternal, onDelete }: WorkspaceInfoBarProps) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 text-sm">
      <span className="font-medium">{workspace.name}</span>
      <StatusBadge status={workspace.status} />
      <span className="text-gray-400 text-xs truncate flex-1" title={workspace.path}>
        {workspace.path}
      </span>
      <button
        onClick={onOpenExternal}
        className="p-1 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded"
        title="Open in new tab"
      >
        <ExternalLink className="w-4 h-4" />
      </button>
      <button
        onClick={onDelete}
        className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
        title="Delete workspace"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

// ============================================================================
// Main IDE Viewer Component
// ============================================================================

export function IDEViewer({
  agentId,
  workspaceId: initialWorkspaceId,
  height = 700,
  showFileTree = true,
  showHeader = true,
  onWorkspaceChange,
  onReady,
}: IDEViewerProps) {
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    initialWorkspaceId || null
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const {
    workspace,
    codeServerUrl,
    loading,
    error,
    getCodeServerUrl,
    deleteWorkspace,
    refreshUrlIfNeeded,
  } = useWorkspace(selectedWorkspaceId);

  const { createWorkspace } = useWorkspaces(agentId);

  // Fetch code-server URL when workspace becomes active
  useEffect(() => {
    if (workspace?.status === 'active' && !codeServerUrl) {
      getCodeServerUrl();
    }
  }, [workspace?.status, codeServerUrl, getCodeServerUrl]);

  // Notify parent when URL is ready
  useEffect(() => {
    if (codeServerUrl && onReady) {
      onReady(codeServerUrl);
    }
  }, [codeServerUrl, onReady]);

  // Poll for workspace status if creating
  useEffect(() => {
    if (workspace?.status === 'creating') {
      const interval = setInterval(() => {
        // The hook will refetch workspace status
        refreshUrlIfNeeded();
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [workspace?.status, refreshUrlIfNeeded]);

  // Handle workspace selection
  const handleWorkspaceSelect = useCallback(
    (ws: Workspace) => {
      setSelectedWorkspaceId(ws.id);
      onWorkspaceChange?.(ws.id);
    },
    [onWorkspaceChange]
  );

  // Handle workspace creation
  const handleCreateWorkspace = useCallback(
    async (name?: string) => {
      setCreateLoading(true);
      try {
        const newWorkspace = await createWorkspace({ name });
        if (newWorkspace) {
          setSelectedWorkspaceId(newWorkspace.id);
          onWorkspaceChange?.(newWorkspace.id);
          setShowCreateModal(false);
        }
      } finally {
        setCreateLoading(false);
      }
    },
    [createWorkspace, onWorkspaceChange]
  );

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (!workspace) return;
    if (confirm(`Delete workspace "${workspace.name}"? This cannot be undone.`)) {
      const success = await deleteWorkspace();
      if (success) {
        setSelectedWorkspaceId(null);
      }
    }
  }, [workspace, deleteWorkspace]);

  // Open in new tab
  const handleOpenExternal = useCallback(async () => {
    const url = await refreshUrlIfNeeded();
    if (url) {
      window.open(url, '_blank');
    }
  }, [refreshUrlIfNeeded]);

  return (
    <div
      className="flex flex-col border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-900"
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {/* Header with workspace selector */}
      {showHeader && (
        <WorkspaceSelector
          agentId={agentId}
          selectedId={selectedWorkspaceId}
          onSelect={handleWorkspaceSelect}
          onCreate={() => setShowCreateModal(true)}
        />
      )}

      {/* Workspace info bar */}
      {workspace && (
        <WorkspaceInfoBar
          workspace={workspace}
          onOpenExternal={handleOpenExternal}
          onDelete={handleDelete}
        />
      )}

      {/* Main content area */}
      <div className="flex-1 flex min-h-0">
        {/* File tree sidebar */}
        {showFileTree && selectedWorkspaceId && (
          <div className="w-56 border-r border-gray-200 dark:border-gray-700 overflow-y-auto bg-gray-50 dark:bg-gray-800/50">
            <FileTree workspaceId={selectedWorkspaceId} />
          </div>
        )}

        {/* Code server iframe */}
        <div className="flex-1 min-h-0">
          <CodeServerFrame
            url={codeServerUrl}
            loading={loading}
            error={error}
            workspace={workspace}
            onRefreshUrl={getCodeServerUrl}
          />
        </div>
      </div>

      {/* Create workspace modal */}
      <CreateWorkspaceModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateWorkspace}
        loading={createLoading}
      />
    </div>
  );
}

// ============================================================================
// Compact IDE Viewer (no file tree, no header)
// ============================================================================

export interface CompactIDEViewerProps {
  agentId: string;
  workspaceId: string;
  height?: number | string;
}

export function CompactIDEViewer({
  agentId,
  workspaceId,
  height = 500,
}: CompactIDEViewerProps) {
  return (
    <IDEViewer
      agentId={agentId}
      workspaceId={workspaceId}
      showFileTree={false}
      showHeader={false}
      height={height}
    />
  );
}

export default IDEViewer;
