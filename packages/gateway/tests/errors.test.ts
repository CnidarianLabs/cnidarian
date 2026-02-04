/**
 * Error Handling Tests
 */

import { describe, it, expect, vi } from 'vitest';
import {
  ErrorCode,
  classifyError,
  getUserMessage,
  createErrorResponse,
  logError,
  withRetry,
} from '../src/errors.js';

describe('classifyError', () => {
  it('classifies timeout errors', () => {
    const error = classifyError(new Error('Request timeout'));

    expect(error.code).toBe(ErrorCode.ORCHESTRATOR_TIMEOUT);
  });

  it('classifies rate limit errors', () => {
    const error = classifyError(new Error('Rate limit exceeded'));

    expect(error.code).toBe(ErrorCode.RATE_LIMITED);
  });

  it('classifies session errors', () => {
    const error = classifyError(new Error('Session not found'));

    expect(error.code).toBe(ErrorCode.SESSION_ERROR);
  });

  it('classifies validation errors', () => {
    const error = classifyError(new Error('Invalid input format'));

    expect(error.code).toBe(ErrorCode.VALIDATION_ERROR);
  });

  it('classifies unknown errors', () => {
    const error = classifyError('not an error object');

    expect(error.code).toBe(ErrorCode.UNKNOWN_ERROR);
  });

  it('defaults to orchestrator error', () => {
    const error = classifyError(new Error('Something went wrong'));

    expect(error.code).toBe(ErrorCode.ORCHESTRATOR_ERROR);
  });

  it('preserves original error', () => {
    const original = new Error('Original error');
    const error = classifyError(original);

    expect(error.originalError).toBe(original);
  });
});

describe('getUserMessage', () => {
  it('returns friendly message for timeout', () => {
    const error = {
      code: ErrorCode.ORCHESTRATOR_TIMEOUT,
      message: 'timeout',
    };

    const message = getUserMessage(error);

    expect(message).toContain('longer than expected');
  });

  it('returns friendly message for rate limit', () => {
    const error = {
      code: ErrorCode.RATE_LIMITED,
      message: 'rate limited',
    };

    const message = getUserMessage(error);

    expect(message).toContain('too quickly');
  });

  it('returns generic message for unknown errors', () => {
    const error = {
      code: ErrorCode.UNKNOWN_ERROR,
      message: 'unknown',
    };

    const message = getUserMessage(error);

    expect(message).toContain('Something went wrong');
  });
});

describe('createErrorResponse', () => {
  it('creates error response with replyTo', () => {
    const msg = {
      id: 'msg-1',
      channel: 'telegram' as const,
      userId: 'user-1',
      text: 'Hello',
      timestamp: new Date(),
    };

    const response = createErrorResponse(new Error('Test error'), msg);

    expect(response.replyTo).toBe('msg-1');
    expect(response.isError).toBe(true);
    expect(response.metadata?.errorCode).toBeDefined();
  });

  it('does not expose internal error message', () => {
    const response = createErrorResponse(
      new Error('Internal database connection failed: password incorrect')
    );

    expect(response.text).not.toContain('password');
    expect(response.text).not.toContain('database');
  });
});

describe('logError', () => {
  it('calls log handler with entry', () => {
    const handler = vi.fn();
    const error = {
      code: ErrorCode.ORCHESTRATOR_ERROR,
      message: 'Test error',
      originalError: new Error('Original'),
    };

    logError(error, { userId: 'user-1' }, handler);

    expect(handler).toHaveBeenCalledWith({
      timestamp: expect.any(Date),
      code: ErrorCode.ORCHESTRATOR_ERROR,
      message: 'Original',
      stack: expect.any(String),
      context: { userId: 'user-1' },
    });
  });

  it('uses console.error when no handler provided', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const error = {
      code: ErrorCode.ORCHESTRATOR_ERROR,
      message: 'Test error',
    };

    logError(error);

    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });
});

describe('withRetry', () => {
  it('returns on first success', async () => {
    const operation = vi.fn().mockResolvedValue('success');

    const result = await withRetry(operation);

    expect(result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('retries on failure', async () => {
    let attempt = 0;
    const operation = vi.fn().mockImplementation(async () => {
      attempt++;
      if (attempt < 3) {
        throw new Error('Transient error');
      }
      return 'success';
    });

    const result = await withRetry(operation, {
      maxRetries: 3,
      baseDelayMs: 10,
    });

    expect(result).toBe('success');
    expect(operation).toHaveBeenCalledTimes(3);
  });

  it('throws after max retries', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('Persistent error'));

    await expect(
      withRetry(operation, { maxRetries: 2, baseDelayMs: 10 })
    ).rejects.toThrow('Persistent error');

    expect(operation).toHaveBeenCalledTimes(3); // 1 + 2 retries
  });

  it('does not retry validation errors', async () => {
    const operation = vi
      .fn()
      .mockRejectedValue(new Error('Validation failed: invalid format'));

    await expect(
      withRetry(operation, { maxRetries: 3, baseDelayMs: 10 })
    ).rejects.toThrow();

    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('does not retry rate limit errors', async () => {
    const operation = vi
      .fn()
      .mockRejectedValue(new Error('Rate limit exceeded'));

    await expect(
      withRetry(operation, { maxRetries: 3, baseDelayMs: 10 })
    ).rejects.toThrow();

    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('uses exponential backoff', async () => {
    const delays: number[] = [];
    let lastTime = Date.now();

    const operation = vi.fn().mockImplementation(async () => {
      const now = Date.now();
      delays.push(now - lastTime);
      lastTime = now;
      throw new Error('Always fails');
    });

    await expect(
      withRetry(operation, { maxRetries: 2, baseDelayMs: 50, maxDelayMs: 500 })
    ).rejects.toThrow();

    // First call is immediate, subsequent calls have increasing delays
    expect(delays[1]).toBeGreaterThanOrEqual(40); // ~50ms
    expect(delays[2]).toBeGreaterThanOrEqual(80); // ~100ms
  });
});
