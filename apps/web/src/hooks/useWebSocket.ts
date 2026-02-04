import { useCallback, useEffect, useRef, useState } from 'react';

export interface WebSocketMessage {
  type:
    | 'connected'
    | 'token'
    | 'tool_call'
    | 'tool_result'
    | 'done'
    | 'error'
    | 'pong'
    | 'typing_ack';
  content?: string;
  agentId?: string;
  sessionId?: string;
  toolName?: string;
  toolArgs?: object;
  toolResult?: unknown;
  error?: string;
  timestamp?: string;
  fullResponse?: string;
}

export interface UseWebSocketOptions {
  agentId: string;
  onToken?: (token: string, sessionId: string) => void;
  onDone?: (fullResponse: string, sessionId: string) => void;
  onError?: (error: string) => void;
  onToolCall?: (toolName: string, toolArgs: object, sessionId: string) => void;
  onToolResult?: (toolName: string, result: unknown, sessionId: string) => void;
  onConnected?: (sessionId: string) => void;
  enabled?: boolean;
  reconnectAttempts?: number;
  reconnectDelay?: number;
}

export interface UseWebSocketReturn {
  isConnected: boolean;
  sessionId: string | null;
  sendMessage: (content: string, sessionId?: string) => void;
  sendPing: () => void;
  sendTyping: () => void;
  reconnect: () => void;
}

export function useWebSocket(options: UseWebSocketOptions): UseWebSocketReturn {
  const {
    agentId,
    onToken,
    onDone,
    onError,
    onToolCall,
    onToolResult,
    onConnected,
    enabled = true,
    reconnectAttempts = 3,
    reconnectDelay = 1000,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getWebSocketUrl = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = process.env.NEXT_PUBLIC_API_URL?.replace(/^https?:\/\//, '') || 'localhost:3001';
    return `${protocol}//${host}/ws/agents/${agentId}`;
  }, [agentId]);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const msg: WebSocketMessage = JSON.parse(event.data);

        switch (msg.type) {
          case 'connected':
            setSessionId(msg.sessionId || null);
            onConnected?.(msg.sessionId || '');
            break;

          case 'token':
            onToken?.(msg.content || '', msg.sessionId || '');
            break;

          case 'done':
            onDone?.(msg.fullResponse || '', msg.sessionId || '');
            break;

          case 'error':
            onError?.(msg.error || 'Unknown error');
            break;

          case 'tool_call':
            onToolCall?.(msg.toolName || '', msg.toolArgs || {}, msg.sessionId || '');
            break;

          case 'tool_result':
            onToolResult?.(msg.toolName || '', msg.toolResult, msg.sessionId || '');
            break;

          case 'pong':
            // Heartbeat received
            break;

          case 'typing_ack':
            // Typing acknowledged
            break;
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    },
    [onToken, onDone, onError, onToolCall, onToolResult, onConnected]
  );

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const ws = new WebSocket(getWebSocketUrl());

      ws.onopen = () => {
        setIsConnected(true);
        reconnectCountRef.current = 0;
      };

      ws.onmessage = handleMessage;

      ws.onclose = () => {
        setIsConnected(false);
        setSessionId(null);

        // Attempt reconnection
        if (reconnectCountRef.current < reconnectAttempts && enabled) {
          reconnectCountRef.current++;
          const delay = reconnectDelay * Math.pow(2, reconnectCountRef.current - 1);

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        onError?.('Connection error');
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Failed to create WebSocket:', err);
      onError?.('Failed to connect');
    }
  }, [getWebSocketUrl, handleMessage, onError, reconnectAttempts, reconnectDelay, enabled]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsConnected(false);
    setSessionId(null);
  }, []);

  const sendMessage = useCallback(
    (content: string, customSessionId?: string) => {
      if (wsRef.current?.readyState !== WebSocket.OPEN) {
        onError?.('Not connected');
        return;
      }

      wsRef.current.send(
        JSON.stringify({
          type: 'message',
          content,
          sessionId: customSessionId || sessionId,
        })
      );
    },
    [sessionId, onError]
  );

  const sendPing = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'ping' }));
    }
  }, []);

  const sendTyping = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing' }));
    }
  }, []);

  const reconnect = useCallback(() => {
    disconnect();
    reconnectCountRef.current = 0;
    connect();
  }, [disconnect, connect]);

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    if (enabled && agentId) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [enabled, agentId, connect, disconnect]);

  // Heartbeat to keep connection alive
  useEffect(() => {
    if (!isConnected) return;

    const interval = setInterval(() => {
      sendPing();
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [isConnected, sendPing]);

  return {
    isConnected,
    sessionId,
    sendMessage,
    sendPing,
    sendTyping,
    reconnect,
  };
}
