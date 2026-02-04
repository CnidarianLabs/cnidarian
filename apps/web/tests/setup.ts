import '@testing-library/jest-dom';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { setupServer } from 'msw/node';
import { HttpResponse, http } from 'msw';

// Mock API handlers
export const handlers = [
  // List agents
  http.get('http://localhost:3001/api/agents', () => {
    return HttpResponse.json({
      agents: [],
      total: 0,
      page: 1,
      pageSize: 20,
    });
  }),

  // Create agent
  http.post('http://localhost:3001/api/agents', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      id: 'new-agent-id',
      name: body.name,
      persona: body.persona || null,
      model: body.model || 'qwen2.5:72b',
      systemPrompt: body.systemPrompt || null,
      tools: body.tools || [],
      status: 'idle',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { status: 201 });
  }),

  // Get single agent
  http.get('http://localhost:3001/api/agents/:id', ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      name: 'Test Agent',
      persona: 'ARCHITECT',
      model: 'qwen2.5:72b',
      systemPrompt: null,
      tools: [],
      status: 'idle',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }),

  // Update agent
  http.patch('http://localhost:3001/api/agents/:id', async ({ params, request }) => {
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      id: params.id,
      name: body.name || 'Test Agent',
      persona: body.persona || 'ARCHITECT',
      model: body.model || 'qwen2.5:72b',
      systemPrompt: body.systemPrompt || null,
      tools: body.tools || [],
      status: body.status || 'idle',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }),

  // Delete agent
  http.delete('http://localhost:3001/api/agents/:id', () => {
    return new HttpResponse(null, { status: 204 });
  }),
];

export const server = setupServer(...handlers);

// Start server before all tests
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

// Reset handlers after each test
afterEach(() => server.resetHandlers());

// Clean up after all tests
afterAll(() => server.close());
