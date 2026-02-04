'use client';

import { useState, useEffect, useCallback } from 'react';
import { useBrowserSession } from '@/hooks/useBrowser';
import { Loader2, RefreshCw, ArrowLeft, ArrowRight, Camera, AlertCircle } from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

export interface BrowserViewerProps {
  /** Agent ID owning the browser session */
  agentId: string;
  /** Optional session ID (will create new if not provided) */
  sessionId?: string;
  /** Enable live screenshot updates */
  live?: boolean;
  /** Update interval in milliseconds (default 2000) */
  updateInterval?: number;
  /** Show action log panel */
  showActionLog?: boolean;
  /** Show manual controls */
  showControls?: boolean;
  /** Height of the viewer (default 600px) */
  height?: number | string;
  /** Callback when session changes */
  onSessionChange?: (sessionId: string) => void;
}

// ============================================================================
// URL Bar Component
// ============================================================================

interface UrlBarProps {
  url: string;
  loading: boolean;
  onNavigate: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
}

function UrlBar({
  url,
  loading,
  onNavigate,
  onBack,
  onForward,
  onReload,
  canGoBack,
  canGoForward,
}: UrlBarProps) {
  const [inputUrl, setInputUrl] = useState(url);

  useEffect(() => {
    setInputUrl(url);
  }, [url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputUrl && inputUrl !== url) {
      // Add protocol if missing
      let navigateUrl = inputUrl;
      if (!/^https?:\/\//i.test(navigateUrl)) {
        navigateUrl = 'https://' + navigateUrl;
      }
      onNavigate(navigateUrl);
    }
  };

  return (
    <div className="flex items-center gap-2 p-2 bg-gray-100 dark:bg-gray-800 rounded-t-lg border-b border-gray-200 dark:border-gray-700">
      {/* Navigation buttons */}
      <button
        onClick={onBack}
        disabled={!canGoBack || loading}
        className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
        title="Go back"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <button
        onClick={onForward}
        disabled={!canGoForward || loading}
        className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
        title="Go forward"
      >
        <ArrowRight className="w-4 h-4" />
      </button>
      <button
        onClick={onReload}
        disabled={loading}
        className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
        title="Reload"
      >
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      </button>

      {/* URL input */}
      <form onSubmit={handleSubmit} className="flex-1">
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          placeholder="Enter URL..."
          className="w-full px-3 py-1.5 text-sm bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </form>

      {/* Loading indicator */}
      {loading && (
        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
      )}
    </div>
  );
}

// ============================================================================
// Screenshot Display Component
// ============================================================================

interface ScreenshotDisplayProps {
  screenshot: string | null;
  loading: boolean;
  error: string | null;
  onClick?: (x: number, y: number) => void;
}

function ScreenshotDisplay({
  screenshot,
  loading,
  error,
  onClick,
}: ScreenshotDisplayProps) {
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onClick) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1280);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 720);
    onClick(x, y);
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <AlertCircle className="w-12 h-12 mb-4 text-red-500" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (!screenshot && loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p className="text-sm">Loading browser session...</p>
      </div>
    );
  }

  if (!screenshot) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-900 text-gray-500">
        <Camera className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-sm">No screenshot available</p>
        <p className="text-xs mt-1">Navigate to a page to see content</p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full cursor-crosshair bg-gray-100 dark:bg-gray-900"
      onClick={handleClick}
    >
      <img
        src={`data:image/png;base64,${screenshot}`}
        alt="Browser screenshot"
        className="w-full h-full object-contain"
      />
      {loading && (
        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-white" />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Action Log Component
// ============================================================================

export interface BrowserAction {
  id: string;
  type: 'navigate' | 'click' | 'type' | 'screenshot' | 'extract' | 'scroll' | 'other';
  description: string;
  timestamp: Date;
  success: boolean;
  details?: Record<string, unknown>;
}

interface ActionLogProps {
  actions: BrowserAction[];
  maxItems?: number;
}

function ActionLog({ actions, maxItems = 50 }: ActionLogProps) {
  const displayActions = actions.slice(-maxItems);

  const getActionIcon = (type: BrowserAction['type']) => {
    switch (type) {
      case 'navigate':
        return '🌐';
      case 'click':
        return '👆';
      case 'type':
        return '⌨️';
      case 'screenshot':
        return '📷';
      case 'extract':
        return '📝';
      case 'scroll':
        return '📜';
      default:
        return '⚡';
    }
  };

  if (actions.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">
        No actions yet
      </div>
    );
  }

  return (
    <div className="overflow-y-auto max-h-48">
      {displayActions.map((action) => (
        <div
          key={action.id}
          className={`px-3 py-2 border-b border-gray-100 dark:border-gray-800 text-sm ${
            action.success ? '' : 'bg-red-50 dark:bg-red-900/20'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{getActionIcon(action.type)}</span>
            <span className="flex-1 truncate">{action.description}</span>
            <span className="text-xs text-gray-400">
              {action.timestamp.toLocaleTimeString()}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Browser Controls Component
// ============================================================================

interface BrowserControlsProps {
  onTakeScreenshot: () => void;
  onExtractText: () => void;
  onExtractLinks: () => void;
  disabled: boolean;
}

function BrowserControls({
  onTakeScreenshot,
  onExtractText,
  onExtractLinks,
  disabled,
}: BrowserControlsProps) {
  return (
    <div className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
      <button
        onClick={onTakeScreenshot}
        disabled={disabled}
        className="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Screenshot
      </button>
      <button
        onClick={onExtractText}
        disabled={disabled}
        className="px-3 py-1.5 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Extract Text
      </button>
      <button
        onClick={onExtractLinks}
        disabled={disabled}
        className="px-3 py-1.5 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Extract Links
      </button>
    </div>
  );
}

// ============================================================================
// Main Browser Viewer Component
// ============================================================================

export function BrowserViewer({
  agentId,
  sessionId: initialSessionId,
  live = false,
  updateInterval = 2000,
  showActionLog = true,
  showControls = true,
  height = 600,
  onSessionChange,
}: BrowserViewerProps) {
  const {
    session,
    screenshot,
    actions,
    loading,
    error,
    navigate,
    goBack,
    goForward,
    reload,
    takeScreenshot,
    extractText,
    extractLinks,
    clickAt,
  } = useBrowserSession(agentId, initialSessionId);

  // Live updates
  useEffect(() => {
    if (!live || !session) return;

    const interval = setInterval(() => {
      takeScreenshot();
    }, updateInterval);

    return () => clearInterval(interval);
  }, [live, session, updateInterval, takeScreenshot]);

  // Notify parent of session changes
  useEffect(() => {
    if (session && onSessionChange) {
      onSessionChange(session.id);
    }
  }, [session, onSessionChange]);

  const canGoBack = (session?.historyIndex ?? 0) > 0;
  const canGoForward =
    (session?.historyIndex ?? 0) < (session?.history?.length ?? 0) - 1;

  return (
    <div
      className="flex flex-col border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-900"
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {/* URL Bar */}
      <UrlBar
        url={session?.currentUrl || ''}
        loading={loading}
        onNavigate={navigate}
        onBack={goBack}
        onForward={goForward}
        onReload={reload}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
      />

      {/* Main content area */}
      <div className="flex-1 flex">
        {/* Screenshot area */}
        <div className="flex-1 min-h-0">
          <ScreenshotDisplay
            screenshot={screenshot}
            loading={loading}
            error={error}
            onClick={showControls ? clickAt : undefined}
          />
        </div>

        {/* Action log sidebar */}
        {showActionLog && (
          <div className="w-64 border-l border-gray-200 dark:border-gray-700 flex flex-col">
            <div className="p-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase">
                Action Log
              </h3>
            </div>
            <div className="flex-1 overflow-hidden">
              <ActionLog actions={actions} />
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      {showControls && (
        <BrowserControls
          onTakeScreenshot={takeScreenshot}
          onExtractText={extractText}
          onExtractLinks={extractLinks}
          disabled={loading || !session}
        />
      )}
    </div>
  );
}

// ============================================================================
// Compact Browser Viewer
// ============================================================================

export interface CompactBrowserViewerProps {
  agentId: string;
  sessionId?: string;
  height?: number | string;
}

export function CompactBrowserViewer({
  agentId,
  sessionId,
  height = 400,
}: CompactBrowserViewerProps) {
  return (
    <BrowserViewer
      agentId={agentId}
      sessionId={sessionId}
      showActionLog={false}
      showControls={false}
      height={height}
    />
  );
}

export default BrowserViewer;
