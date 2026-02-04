import { v4 as uuid } from 'uuid';

/**
 * Session status
 */
export type SessionStatus = 'active' | 'ended' | 'expired';

/**
 * Session message role
 */
export type MessageRole = 'user' | 'assistant' | 'system';

/**
 * Session message
 */
export interface SessionMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

/**
 * Session entity
 */
export interface Session {
  id: string;
  agentId: string;
  userId: string | null;
  channel: string;
  status: SessionStatus;
  messages: SessionMessage[];
  metadata: Record<string, unknown>;
  startedAt: Date;
  endedAt: Date | null;
  lastActivityAt: Date;
}

/**
 * Create session request
 */
export interface CreateSessionRequest {
  agentId: string;
  channel?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Session response (for API)
 */
export interface SessionResponse {
  id: string;
  agentId: string;
  channel: string;
  status: SessionStatus;
  messageCount: number;
  metadata: Record<string, unknown>;
  startedAt: string;
  endedAt: string | null;
  lastActivityAt: string;
}

/**
 * Session with messages response
 */
export interface SessionWithMessagesResponse extends SessionResponse {
  messages: Array<{
    id: string;
    role: MessageRole;
    content: string;
    timestamp: string;
    metadata?: Record<string, unknown>;
  }>;
}

/**
 * List sessions options
 */
export interface ListSessionsOptions {
  agentId?: string;
  status?: SessionStatus;
  page?: number;
  pageSize?: number;
}

/**
 * Session store interface
 */
export interface SessionStore {
  create(data: CreateSessionRequest, userId?: string): Promise<Session>;
  findById(id: string): Promise<Session | null>;
  findByAgentId(agentId: string, options?: ListSessionsOptions): Promise<{ sessions: Session[]; total: number }>;
  findByUserId(userId: string, options?: ListSessionsOptions): Promise<{ sessions: Session[]; total: number }>;
  addMessage(sessionId: string, message: Omit<SessionMessage, 'id' | 'timestamp'>): Promise<SessionMessage>;
  end(id: string): Promise<Session | null>;
  updateActivity(id: string): Promise<void>;
  getMessages(sessionId: string, options?: { limit?: number; offset?: number }): Promise<SessionMessage[]>;
}

/**
 * Create an in-memory session store for development/testing
 */
export function createInMemorySessionStore(): SessionStore {
  const sessions = new Map<string, Session>();

  return {
    async create(data: CreateSessionRequest, userId?: string): Promise<Session> {
      const now = new Date();
      const session: Session = {
        id: uuid(),
        agentId: data.agentId,
        userId: userId || null,
        channel: data.channel || 'api',
        status: 'active',
        messages: [],
        metadata: data.metadata || {},
        startedAt: now,
        endedAt: null,
        lastActivityAt: now,
      };

      sessions.set(session.id, session);
      return session;
    },

    async findById(id: string): Promise<Session | null> {
      return sessions.get(id) || null;
    },

    async findByAgentId(
      agentId: string,
      options: ListSessionsOptions = {}
    ): Promise<{ sessions: Session[]; total: number }> {
      const page = options.page ?? 1;
      const pageSize = options.pageSize ?? 20;

      let filtered = Array.from(sessions.values()).filter(
        (s) => s.agentId === agentId
      );

      if (options.status) {
        filtered = filtered.filter((s) => s.status === options.status);
      }

      // Sort by lastActivityAt descending
      filtered.sort(
        (a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime()
      );

      const total = filtered.length;
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);

      return { sessions: paged, total };
    },

    async findByUserId(
      userId: string,
      options: ListSessionsOptions = {}
    ): Promise<{ sessions: Session[]; total: number }> {
      const page = options.page ?? 1;
      const pageSize = options.pageSize ?? 20;

      let filtered = Array.from(sessions.values()).filter(
        (s) => s.userId === userId
      );

      if (options.agentId) {
        filtered = filtered.filter((s) => s.agentId === options.agentId);
      }

      if (options.status) {
        filtered = filtered.filter((s) => s.status === options.status);
      }

      // Sort by lastActivityAt descending
      filtered.sort(
        (a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime()
      );

      const total = filtered.length;
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);

      return { sessions: paged, total };
    },

    async addMessage(
      sessionId: string,
      message: Omit<SessionMessage, 'id' | 'timestamp'>
    ): Promise<SessionMessage> {
      const session = sessions.get(sessionId);
      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      const fullMessage: SessionMessage = {
        ...message,
        id: uuid(),
        timestamp: new Date(),
      };

      session.messages.push(fullMessage);
      session.lastActivityAt = new Date();

      return fullMessage;
    },

    async end(id: string): Promise<Session | null> {
      const session = sessions.get(id);
      if (!session) {
        return null;
      }

      session.status = 'ended';
      session.endedAt = new Date();
      return session;
    },

    async updateActivity(id: string): Promise<void> {
      const session = sessions.get(id);
      if (session) {
        session.lastActivityAt = new Date();
      }
    },

    async getMessages(
      sessionId: string,
      options: { limit?: number; offset?: number } = {}
    ): Promise<SessionMessage[]> {
      const session = sessions.get(sessionId);
      if (!session) {
        return [];
      }

      const limit = options.limit ?? 100;
      const offset = options.offset ?? 0;

      return session.messages.slice(offset, offset + limit);
    },
  };
}

/**
 * Convert session to API response format
 */
export function toSessionResponse(session: Session): SessionResponse {
  return {
    id: session.id,
    agentId: session.agentId,
    channel: session.channel,
    status: session.status,
    messageCount: session.messages.length,
    metadata: session.metadata,
    startedAt: session.startedAt.toISOString(),
    endedAt: session.endedAt?.toISOString() || null,
    lastActivityAt: session.lastActivityAt.toISOString(),
  };
}

/**
 * Convert session with messages to API response format
 */
export function toSessionWithMessagesResponse(
  session: Session
): SessionWithMessagesResponse {
  return {
    ...toSessionResponse(session),
    messages: session.messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp.toISOString(),
      metadata: m.metadata,
    })),
  };
}
