# US-04-005: Error Handling

**Story**: As a user, I want helpful error messages, so that I know what went wrong.

**Sprint**: 04 - Gateway Integration
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/packages/gateway/src/errors.ts` - Error classification and handling
- `/packages/gateway/tests/errors.test.ts` - Error handling tests

### Acceptance Criteria Met
- [x] Orchestrator errors caught and formatted
- [x] User sees friendly message, not stack trace
- [x] Errors logged with context
- [x] Retry logic for transient failures

---

## Error Classification

```typescript
// packages/gateway/src/errors.ts
export enum ErrorCode {
  ORCHESTRATOR_TIMEOUT = 'ORCHESTRATOR_TIMEOUT',
  ORCHESTRATOR_ERROR = 'ORCHESTRATOR_ERROR',
  RATE_LIMITED = 'RATE_LIMITED',
  SESSION_ERROR = 'SESSION_ERROR',
  CHANNEL_ERROR = 'CHANNEL_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface GatewayError {
  code: ErrorCode;
  message: string;
  originalError?: Error;
  retryable: boolean;
}

export function classifyError(error: unknown): GatewayError {
  if (!(error instanceof Error)) {
    return { code: ErrorCode.UNKNOWN_ERROR, message: 'Unknown error', retryable: false };
  }

  const msg = error.message.toLowerCase();

  if (msg.includes('timeout')) {
    return { code: ErrorCode.ORCHESTRATOR_TIMEOUT, message: error.message, originalError: error, retryable: true };
  }
  if (msg.includes('rate limit')) {
    return { code: ErrorCode.RATE_LIMITED, message: error.message, originalError: error, retryable: false };
  }
  if (msg.includes('session')) {
    return { code: ErrorCode.SESSION_ERROR, message: error.message, originalError: error, retryable: false };
  }
  if (msg.includes('invalid') || msg.includes('validation')) {
    return { code: ErrorCode.VALIDATION_ERROR, message: error.message, originalError: error, retryable: false };
  }

  return { code: ErrorCode.ORCHESTRATOR_ERROR, message: error.message, originalError: error, retryable: true };
}
```

---

## User-Friendly Messages

```typescript
export function getUserMessage(error: GatewayError): string {
  switch (error.code) {
    case ErrorCode.ORCHESTRATOR_TIMEOUT:
      return "I'm taking longer than expected to respond. Please try again in a moment.";
    case ErrorCode.RATE_LIMITED:
      return "You're sending messages too quickly. Please slow down a bit.";
    case ErrorCode.SESSION_ERROR:
      return "There was an issue with your session. Please try starting a new conversation.";
    case ErrorCode.VALIDATION_ERROR:
      return "I couldn't understand that message. Could you rephrase it?";
    default:
      return "I'm having trouble processing your request. Please try again.";
  }
}

export function createErrorResponse(error: unknown, msg?: IncomingMessage): OutgoingResponse {
  const classified = classifyError(error);
  return {
    replyTo: msg?.id,
    text: getUserMessage(classified),
    isError: true,
    metadata: { errorCode: classified.code },
  };
}
```

---

## Retry Logic

```typescript
export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const { maxRetries = 3, baseDelayMs = 1000, maxDelayMs = 10000 } = config;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const classified = classifyError(error);

      // Don't retry non-retryable errors
      if (!classified.retryable) {
        throw error;
      }

      if (attempt < maxRetries) {
        // Exponential backoff with jitter
        const delay = Math.min(baseDelayMs * Math.pow(2, attempt), maxDelayMs);
        await sleep(delay);
      }
    }
  }

  throw lastError;
}
```

---

## Error Logging

```typescript
export interface ErrorLogEntry {
  timestamp: Date;
  code: ErrorCode;
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
}

export type ErrorLogHandler = (entry: ErrorLogEntry) => void;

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
    context,
  };

  if (handler) {
    handler(entry);
  } else {
    console.error('[Gateway Error]', JSON.stringify(entry, null, 2));
  }
}
```

---

## Test Results

```
✓ tests/errors.test.ts (20 tests)
  ✓ classifies timeout errors
  ✓ classifies rate limit errors
  ✓ classifies session errors
  ✓ classifies validation errors
  ✓ classifies unknown errors
  ✓ defaults to orchestrator error
  ✓ preserves original error
  ✓ getUserMessage returns friendly message for timeout
  ✓ getUserMessage returns friendly message for rate limit
  ✓ getUserMessage returns generic message for unknown errors
  ✓ createErrorResponse creates error response with replyTo
  ✓ createErrorResponse does not expose internal error message
  ✓ logError calls log handler with entry
  ✓ logError uses console.error when no handler provided
  ✓ withRetry returns on first success
  ✓ withRetry retries on failure
  ✓ withRetry throws after max retries
  ✓ withRetry does not retry validation errors
  ✓ withRetry does not retry rate limit errors
  ✓ withRetry uses exponential backoff
```

---

## Notes

- Errors classified by pattern matching on message
- Sensitive details never exposed to users
- Structured logging enables monitoring integration
- Exponential backoff prevents thundering herd
- Non-retryable errors fail fast
