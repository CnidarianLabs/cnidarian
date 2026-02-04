/**
 * Error Handling
 *
 * User-friendly error messages and logging.
 */

import type { OutgoingResponse, IncomingMessage } from './types.js';

// ============================================================================
// Error Types
// ============================================================================

export enum ErrorCode {
  ORCHESTRATOR_TIMEOUT = 'ORCHESTRATOR_TIMEOUT',
  ORCHESTRATOR_ERROR = 'ORCHESTRATOR_ERROR',
  SESSION_ERROR = 'SESSION_ERROR',
  CHANNEL_ERROR = 'CHANNEL_ERROR',
  RATE_LIMITED = 'RATE_LIMITED',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface GatewayError {
  code: ErrorCode;
  message: string;
  originalError?: Error;
  context?: Record<string, unknown>;
}

// ============================================================================
// Error Classification
// ============================================================================

/**
 * Classify an error into a GatewayError
 */
export function classifyError(error: unknown): GatewayError {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (message.includes('timeout')) {
      return {
        code: ErrorCode.ORCHESTRATOR_TIMEOUT,
        message: 'Request timed out',
        originalError: error,
      };
    }

    if (message.includes('rate limit')) {
      return {
        code: ErrorCode.RATE_LIMITED,
        message: 'Rate limited',
        originalError: error,
      };
    }

    if (message.includes('session')) {
      return {
        code: ErrorCode.SESSION_ERROR,
        message: 'Session error',
        originalError: error,
      };
    }

    if (message.includes('validation') || message.includes('invalid')) {
      return {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid input',
        originalError: error,
      };
    }

    return {
      code: ErrorCode.ORCHESTRATOR_ERROR,
      message: 'Processing error',
      originalError: error,
    };
  }

  return {
    code: ErrorCode.UNKNOWN_ERROR,
    message: 'An unexpected error occurred',
    originalError: error instanceof Error ? error : new Error(String(error)),
  };
}

// ============================================================================
// User-Friendly Messages
// ============================================================================

const USER_MESSAGES: Record<ErrorCode, string> = {
  [ErrorCode.ORCHESTRATOR_TIMEOUT]:
    "I'm taking longer than expected to respond. Please try again in a moment.",
  [ErrorCode.ORCHESTRATOR_ERROR]:
    "I'm having trouble processing your request right now. Please try again.",
  [ErrorCode.SESSION_ERROR]:
    'There was an issue with your session. Your conversation may have been reset.',
  [ErrorCode.CHANNEL_ERROR]:
    "There's a problem with the messaging service. Please try again later.",
  [ErrorCode.RATE_LIMITED]:
    "You're sending messages too quickly. Please wait a moment before trying again.",
  [ErrorCode.VALIDATION_ERROR]:
    "I couldn't understand your request. Please try rephrasing it.",
  [ErrorCode.UNKNOWN_ERROR]:
    "Something went wrong on my end. Please try again later.",
};

/**
 * Get a user-friendly message for an error
 */
export function getUserMessage(error: GatewayError): string {
  return USER_MESSAGES[error.code] || USER_MESSAGES[ErrorCode.UNKNOWN_ERROR];
}

// ============================================================================
// Error Response
// ============================================================================

/**
 * Create an error response for the user
 */
export function createErrorResponse(
  error: unknown,
  message?: IncomingMessage
): OutgoingResponse {
  const gatewayError = classifyError(error);

  return {
    replyTo: message?.id,
    text: getUserMessage(gatewayError),
    isError: true,
    metadata: {
      errorCode: gatewayError.code,
    },
  };
}

// ============================================================================
// Error Logger
// ============================================================================

export interface ErrorLogEntry {
  timestamp: Date;
  code: ErrorCode;
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
}

export type ErrorLogHandler = (entry: ErrorLogEntry) => void;

/**
 * Log an error with context
 */
export function logError(
  error: GatewayError,
  context?: Record<string, unknown>,
  handler?: ErrorLogHandler
): void {
  const entry: ErrorLogEntry = {
    timestamp: new Date(),
    code: error.code,
    message: error.originalError?.message ?? error.message,
    stack: error.originalError?.stack,
    context: { ...error.context, ...context },
  };

  if (handler) {
    handler(entry);
  } else {
    console.error('[Gateway Error]', JSON.stringify(entry, null, 2));
  }
}

// ============================================================================
// Retry Logic
// ============================================================================

export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
};

/**
 * Retry an operation with exponential backoff
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const { maxRetries, baseDelayMs, maxDelayMs } = {
    ...DEFAULT_RETRY_CONFIG,
    ...config,
  };

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry validation errors or rate limits
      const classified = classifyError(error);
      if (
        classified.code === ErrorCode.VALIDATION_ERROR ||
        classified.code === ErrorCode.RATE_LIMITED
      ) {
        throw error;
      }

      if (attempt < maxRetries) {
        const delay = Math.min(baseDelayMs * Math.pow(2, attempt), maxDelayMs);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
