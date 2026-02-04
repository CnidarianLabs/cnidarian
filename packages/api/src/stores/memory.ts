import { randomUUID } from 'crypto';
import type { Agent, AgentStore, CreateAgentRequest, UpdateAgentRequest } from '../types.js';

/**
 * In-memory agent store for testing
 * Production should use the PostgreSQL store via @cnidarian/memory
 */
export function createInMemoryAgentStore(): AgentStore {
  const agents = new Map<string, Agent>();

  return {
    async create(data: CreateAgentRequest, ownerId?: string): Promise<Agent> {
      const now = new Date();
      const agent: Agent = {
        id: randomUUID(),
        name: data.name,
        persona: data.persona ?? null,
        model: data.model ?? 'qwen2.5:72b',
        systemPrompt: data.systemPrompt ?? null,
        tools: data.tools ?? [],
        status: 'idle',
        ownerId: ownerId ?? null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      agents.set(agent.id, agent);
      return agent;
    },

    async findById(id: string): Promise<Agent | null> {
      const agent = agents.get(id);
      if (!agent || agent.deletedAt !== null) {
        return null;
      }
      return agent;
    },

    async findAll(options?: { page?: number; pageSize?: number }): Promise<{ agents: Agent[]; total: number }> {
      const page = options?.page ?? 1;
      const pageSize = options?.pageSize ?? 20;

      const allAgents = Array.from(agents.values())
        .filter(agent => agent.deletedAt === null)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      const start = (page - 1) * pageSize;
      const paginatedAgents = allAgents.slice(start, start + pageSize);

      return {
        agents: paginatedAgents,
        total: allAgents.length,
      };
    },

    async update(id: string, data: UpdateAgentRequest): Promise<Agent | null> {
      const agent = agents.get(id);
      if (!agent || agent.deletedAt !== null) {
        return null;
      }

      const updated: Agent = {
        ...agent,
        name: data.name ?? agent.name,
        persona: data.persona !== undefined ? data.persona : agent.persona,
        model: data.model ?? agent.model,
        systemPrompt: data.systemPrompt !== undefined ? data.systemPrompt : agent.systemPrompt,
        tools: data.tools ?? agent.tools,
        status: data.status ?? agent.status,
        updatedAt: new Date(),
      };

      agents.set(id, updated);
      return updated;
    },

    async softDelete(id: string): Promise<boolean> {
      const agent = agents.get(id);
      if (!agent || agent.deletedAt !== null) {
        return false;
      }

      agent.deletedAt = new Date();
      agents.set(id, agent);
      return true;
    },
  };
}
