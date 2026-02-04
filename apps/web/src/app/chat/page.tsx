'use client';

import { useState, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { MessageSquare, Plus, Loader2, Wifi, WifiOff } from 'lucide-react';
import { useAgents } from '@/hooks/useAgents';
import { useSendMessage } from '@/hooks/useChat';
import { useWebSocket } from '@/hooks/useWebSocket';
import { AgentSelector, MessageList, ChatInput } from '@/components/chat';
import type { Agent, Message } from '@/lib/api';

// Generate UUIDs for messages
function generateId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).substring(2, 15);
}

// Wrapper component to handle Suspense boundary for useSearchParams
export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialAgentId = searchParams.get('agent');

  const { data: agentsData, isLoading: agentsLoading } = useAgents();
  const sendMessage = useSendMessage();

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(
    initialAgentId
  );
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [useStreaming, setUseStreaming] = useState(true);
  const streamingMessageRef = useRef<string>('');
  const streamingMessageIdRef = useRef<string | null>(null);

  const selectedAgent = agentsData?.agents.find(
    (a) => a.id === selectedAgentId
  );

  // WebSocket connection for streaming
  const ws = useWebSocket({
    agentId: selectedAgentId || '',
    enabled: useStreaming && !!selectedAgentId,
    onConnected: (wsSessionId) => {
      if (!sessionId) {
        setSessionId(wsSessionId);
      }
    },
    onToken: (token, _wsSessionId) => {
      streamingMessageRef.current += token;

      // Update the streaming message in real-time
      if (streamingMessageIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === streamingMessageIdRef.current
              ? { ...msg, content: streamingMessageRef.current }
              : msg
          )
        );
      }
    },
    onDone: (fullResponse, wsSessionId) => {
      // Finalize the message
      if (streamingMessageIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === streamingMessageIdRef.current
              ? { ...msg, content: fullResponse }
              : msg
          )
        );
      }

      // Store session ID
      if (!sessionId && wsSessionId) {
        setSessionId(wsSessionId);
      }

      // Reset streaming state
      streamingMessageRef.current = '';
      streamingMessageIdRef.current = null;
      setIsSending(false);
    },
    onError: (error) => {
      // Add error message
      const errorMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: `Error: ${error}`,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => {
        // Remove streaming placeholder if it exists
        const filtered = streamingMessageIdRef.current
          ? prev.filter((m) => m.id !== streamingMessageIdRef.current)
          : prev;
        return [...filtered, errorMessage];
      });

      streamingMessageRef.current = '';
      streamingMessageIdRef.current = null;
      setIsSending(false);
    },
    onToolCall: (toolName, toolArgs, _wsSessionId) => {
      // Update message with tool call info
      if (streamingMessageIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === streamingMessageIdRef.current
              ? {
                  ...msg,
                  toolCalls: [
                    ...(msg.toolCalls || []),
                    {
                      id: generateId(),
                      name: toolName,
                      arguments: toolArgs as Record<string, unknown>,
                      status: 'running' as const,
                    },
                  ],
                }
              : msg
          )
        );
      }
    },
    onToolResult: (toolName, result, _wsSessionId) => {
      // Update tool call status
      if (streamingMessageIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === streamingMessageIdRef.current
              ? {
                  ...msg,
                  toolCalls: msg.toolCalls?.map((tc) =>
                    tc.name === toolName
                      ? { ...tc, status: 'success' as const, result }
                      : tc
                  ),
                }
              : msg
          )
        );
      }
    },
  });

  const handleSelectAgent = useCallback(
    (agent: Agent) => {
      setSelectedAgentId(agent.id);
      setSessionId(null);
      setMessages([]);
      router.push(`/chat?agent=${agent.id}`);
    },
    [router]
  );

  const handleSendStreaming = useCallback(
    (text: string) => {
      if (!selectedAgentId || !ws.isConnected) return;

      // Add user message
      const userMessage: Message = {
        id: generateId(),
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      };

      // Create placeholder for assistant message
      const assistantMessageId = generateId();
      const assistantMessage: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      streamingMessageRef.current = '';
      streamingMessageIdRef.current = assistantMessageId;
      setIsSending(true);

      // Send via WebSocket
      ws.sendMessage(text, sessionId || undefined);
    },
    [selectedAgentId, ws, sessionId]
  );

  const handleSendHttp = useCallback(
    async (text: string) => {
      if (!selectedAgentId) return;

      // Add user message immediately
      const userMessage: Message = {
        id: generateId(),
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setIsSending(true);

      try {
        const response = await sendMessage.mutateAsync({
          agentId: selectedAgentId,
          text,
          sessionId: sessionId || undefined,
        });

        // Store session ID for future messages
        if (!sessionId) {
          setSessionId(response.sessionId);
        }

        // Add assistant message
        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: response.response,
          toolCalls: response.toolsUsed.map((name) => ({
            id: generateId(),
            name,
            arguments: {},
            status: 'success' as const,
          })),
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch (error) {
        // Add error message
        const errorMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: `Error: ${error instanceof Error ? error.message : 'Failed to send message'}`,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsSending(false);
      }
    },
    [selectedAgentId, sessionId, sendMessage]
  );

  const handleSend = useCallback(
    (text: string) => {
      if (useStreaming && ws.isConnected) {
        handleSendStreaming(text);
      } else {
        handleSendHttp(text);
      }
    },
    [useStreaming, ws.isConnected, handleSendStreaming, handleSendHttp]
  );

  const handleNewSession = useCallback(() => {
    setSessionId(null);
    setMessages([]);
    streamingMessageRef.current = '';
    streamingMessageIdRef.current = null;
    ws.reconnect();
  }, [ws]);

  const toggleStreaming = useCallback(() => {
    setUseStreaming((prev) => !prev);
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-4">
          <AgentSelector
            agents={agentsData?.agents || []}
            selectedId={selectedAgentId}
            onSelect={handleSelectAgent}
            isLoading={agentsLoading}
          />

          {selectedAgent && sessionId && (
            <button
              onClick={handleNewSession}
              className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Session
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Streaming toggle */}
          <button
            onClick={toggleStreaming}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-full transition-colors ${
              useStreaming
                ? ws.isConnected
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-yellow-500/20 text-yellow-400'
                : 'bg-muted text-muted-foreground'
            }`}
            title={
              useStreaming
                ? ws.isConnected
                  ? 'Streaming connected'
                  : 'Connecting...'
                : 'Streaming disabled'
            }
          >
            {useStreaming ? (
              ws.isConnected ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <Loader2 className="w-3 h-3 animate-spin" />
              )
            ) : (
              <WifiOff className="w-3 h-3" />
            )}
            {useStreaming ? 'Streaming' : 'HTTP'}
          </button>

          {sessionId && (
            <span className="text-xs text-muted-foreground">
              Session: {sessionId.slice(0, 8)}...
            </span>
          )}
        </div>
      </div>

      {/* Main Content */}
      {!selectedAgentId ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Start a Conversation</h2>
            <p className="text-muted-foreground mb-4">
              Select an agent from the dropdown above to begin chatting.
            </p>
            {agentsLoading && (
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading agents...
              </div>
            )}
            {!agentsLoading && agentsData?.agents.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No agents found.{' '}
                <a href="/agents" className="text-primary hover:underline">
                  Create one first
                </a>
                .
              </p>
            )}
          </div>
        </div>
      ) : (
        <>
          <MessageList messages={messages} isLoading={isSending} />
          <ChatInput
            onSend={handleSend}
            disabled={isSending}
            placeholder={`Message ${selectedAgent?.name || 'agent'}...`}
          />
        </>
      )}
    </div>
  );
}
