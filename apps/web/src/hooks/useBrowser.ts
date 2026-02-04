'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { api } from '@/lib/api';
import type { BrowserAction } from '@/components/browser/browser-viewer';

// ============================================================================
// Types
// ============================================================================

export interface BrowserSessionState {
  id: string;
  agentId: string;
  state: 'active' | 'idle' | 'destroyed';
  currentUrl: string;
  history: string[];
  historyIndex: number;
  createdAt: string;
  lastActivityAt: string;
}

export interface NavigationResult {
  success: boolean;
  url: string;
  statusCode?: number;
  loadTime?: number;
  screenshot?: string;
}

export interface ScreenshotResult {
  success: boolean;
  data: string;
  format: string;
  width: number;
  height: number;
}

export interface TextExtractionResult {
  success: boolean;
  text: string;
  length: number;
}

export interface LinkExtractionResult {
  success: boolean;
  links: Array<{
    text: string;
    href: string;
    isInternal: boolean;
  }>;
  count: number;
}

// ============================================================================
// Hook Implementation
// ============================================================================

export function useBrowserSession(agentId: string, initialSessionId?: string) {
  const [session, setSession] = useState<BrowserSessionState | null>(null);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [actions, setActions] = useState<BrowserAction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const actionIdRef = useRef(0);

  const addAction = useCallback(
    (
      type: BrowserAction['type'],
      description: string,
      success: boolean,
      details?: Record<string, unknown>
    ) => {
      const action: BrowserAction = {
        id: `action-${++actionIdRef.current}`,
        type,
        description,
        timestamp: new Date(),
        success,
        details,
      };
      setActions((prev) => [...prev, action]);
      return action;
    },
    []
  );

  // Initialize session
  useEffect(() => {
    async function initSession() {
      if (session) return;

      setLoading(true);
      setError(null);

      try {
        if (initialSessionId) {
          // Get existing session
          const response = await api.get<BrowserSessionState>(
            `/api/browser/sessions/${initialSessionId}`
          );
          setSession(response.data);
          addAction('other', 'Connected to existing session', true);
        } else {
          // Create new session
          const response = await api.post<BrowserSessionState>(
            `/api/agents/${agentId}/browser/sessions`
          );
          setSession(response.data);
          addAction('other', 'Created new browser session', true);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to initialize session';
        setError(message);
        addAction('other', `Session init failed: ${message}`, false);
      } finally {
        setLoading(false);
      }
    }

    initSession();
  }, [agentId, initialSessionId, session, addAction]);

  // Navigate to URL
  const navigate = useCallback(
    async (url: string) => {
      if (!session) return;

      setLoading(true);
      setError(null);

      try {
        const response = await api.post<NavigationResult>(
          `/api/browser/sessions/${session.id}/navigate`,
          { url }
        );

        if (response.data.success) {
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  currentUrl: response.data.url,
                  history: [...prev.history.slice(0, prev.historyIndex + 1), response.data.url],
                  historyIndex: prev.historyIndex + 1,
                  lastActivityAt: new Date().toISOString(),
                }
              : null
          );

          if (response.data.screenshot) {
            setScreenshot(response.data.screenshot);
          }

          addAction('navigate', `Navigated to ${url}`, true, {
            statusCode: response.data.statusCode,
            loadTime: response.data.loadTime,
          });
        } else {
          addAction('navigate', `Failed to navigate to ${url}`, false);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Navigation failed';
        setError(message);
        addAction('navigate', message, false);
      } finally {
        setLoading(false);
      }
    },
    [session, addAction]
  );

  // Go back
  const goBack = useCallback(async () => {
    if (!session || session.historyIndex <= 0) return;

    setLoading(true);

    try {
      const response = await api.post<NavigationResult>(
        `/api/browser/sessions/${session.id}/back`
      );

      if (response.data.success) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                currentUrl: prev.history[prev.historyIndex - 1] || prev.currentUrl,
                historyIndex: prev.historyIndex - 1,
                lastActivityAt: new Date().toISOString(),
              }
            : null
        );

        if (response.data.screenshot) {
          setScreenshot(response.data.screenshot);
        }

        addAction('navigate', 'Went back', true);
      }
    } catch (err) {
      addAction('navigate', 'Failed to go back', false);
    } finally {
      setLoading(false);
    }
  }, [session, addAction]);

  // Go forward
  const goForward = useCallback(async () => {
    if (!session || session.historyIndex >= session.history.length - 1) return;

    setLoading(true);

    try {
      const response = await api.post<NavigationResult>(
        `/api/browser/sessions/${session.id}/forward`
      );

      if (response.data.success) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                currentUrl: prev.history[prev.historyIndex + 1] || prev.currentUrl,
                historyIndex: prev.historyIndex + 1,
                lastActivityAt: new Date().toISOString(),
              }
            : null
        );

        if (response.data.screenshot) {
          setScreenshot(response.data.screenshot);
        }

        addAction('navigate', 'Went forward', true);
      }
    } catch (err) {
      addAction('navigate', 'Failed to go forward', false);
    } finally {
      setLoading(false);
    }
  }, [session, addAction]);

  // Reload
  const reload = useCallback(async () => {
    if (!session) return;

    setLoading(true);

    try {
      const response = await api.post<NavigationResult>(
        `/api/browser/sessions/${session.id}/reload`
      );

      if (response.data.success && response.data.screenshot) {
        setScreenshot(response.data.screenshot);
      }

      addAction('navigate', 'Reloaded page', response.data.success);
    } catch (err) {
      addAction('navigate', 'Failed to reload', false);
    } finally {
      setLoading(false);
    }
  }, [session, addAction]);

  // Take screenshot
  const takeScreenshot = useCallback(async () => {
    if (!session) return;

    try {
      const response = await api.post<ScreenshotResult>(
        `/api/browser/sessions/${session.id}/screenshot`
      );

      if (response.data.success) {
        setScreenshot(response.data.data);
        addAction('screenshot', 'Took screenshot', true, {
          width: response.data.width,
          height: response.data.height,
        });
      }
    } catch (err) {
      addAction('screenshot', 'Failed to take screenshot', false);
    }
  }, [session, addAction]);

  // Extract text
  const extractText = useCallback(async () => {
    if (!session) return;

    setLoading(true);

    try {
      const response = await api.post<TextExtractionResult>(
        `/api/browser/sessions/${session.id}/extract/text`
      );

      addAction('extract', `Extracted ${response.data.length} characters`, response.data.success);

      return response.data.text;
    } catch (err) {
      addAction('extract', 'Failed to extract text', false);
      return null;
    } finally {
      setLoading(false);
    }
  }, [session, addAction]);

  // Extract links
  const extractLinks = useCallback(async () => {
    if (!session) return;

    setLoading(true);

    try {
      const response = await api.post<LinkExtractionResult>(
        `/api/browser/sessions/${session.id}/extract/links`
      );

      addAction('extract', `Extracted ${response.data.count} links`, response.data.success);

      return response.data.links;
    } catch (err) {
      addAction('extract', 'Failed to extract links', false);
      return null;
    } finally {
      setLoading(false);
    }
  }, [session, addAction]);

  // Click at position
  const clickAt = useCallback(
    async (x: number, y: number) => {
      if (!session) return;

      setLoading(true);

      try {
        const response = await api.post<{ success: boolean; screenshot?: string }>(
          `/api/browser/sessions/${session.id}/click`,
          { x, y }
        );

        if (response.data.success && response.data.screenshot) {
          setScreenshot(response.data.screenshot);
        }

        addAction('click', `Clicked at (${x}, ${y})`, response.data.success);
      } catch (err) {
        addAction('click', `Failed to click at (${x}, ${y})`, false);
      } finally {
        setLoading(false);
      }
    },
    [session, addAction]
  );

  // Destroy session
  const destroySession = useCallback(async () => {
    if (!session) return;

    try {
      await api.delete(`/api/browser/sessions/${session.id}`);
      setSession(null);
      setScreenshot(null);
      addAction('other', 'Session destroyed', true);
    } catch (err) {
      addAction('other', 'Failed to destroy session', false);
    }
  }, [session, addAction]);

  // Clear actions
  const clearActions = useCallback(() => {
    setActions([]);
    actionIdRef.current = 0;
  }, []);

  return {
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
    destroySession,
    clearActions,
  };
}

// ============================================================================
// Browser Sessions List Hook
// ============================================================================

export function useBrowserSessions(agentId: string) {
  const [sessions, setSessions] = useState<BrowserSessionState[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<{ sessions: BrowserSessionState[] }>(
        `/api/agents/${agentId}/browser/sessions`
      );
      setSessions(response.data.sessions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch sessions');
    } finally {
      setLoading(false);
    }
  }, [agentId]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return {
    sessions,
    loading,
    error,
    refresh: fetchSessions,
  };
}

export default useBrowserSession;
