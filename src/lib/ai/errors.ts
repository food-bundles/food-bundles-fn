/**
 * AI Agent Error Handling Utilities
 */

import { AgentApiError } from './types';

export const ERROR_CODES = {
  // Network errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  ABORTED: 'ABORTED',
  
  // HTTP errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMIT: 'RATE_LIMIT',
  PROPOSAL_EXPIRED: 'PROPOSAL_EXPIRED',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  
  // Business logic errors
  LOGIN_REQUIRED: 'LOGIN_REQUIRED',
  MAX_CLARIFICATIONS: 'MAX_CLARIFICATIONS',
  INVALID_PROPOSAL: 'INVALID_PROPOSAL',
  
  // Unknown
  UNKNOWN: 'UNKNOWN',
} as const;

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES];

/**
 * Connection and server problems get the error banner. Every other error
 * (an expired proposal, invalid input, a business rule) is shown as a normal
 * assistant reply instead of a red banner.
 */
const BANNER_ERROR_CODES: readonly string[] = [
  ERROR_CODES.NETWORK_ERROR,
  ERROR_CODES.TIMEOUT,
  ERROR_CODES.SERVER_ERROR,
  ERROR_CODES.RATE_LIMIT,
  ERROR_CODES.UNKNOWN,
  'RATE_LIMIT_EXCEEDED', // backend agent limiter
  'INTERNAL_ERROR', // backend 500 body
];

export function showsErrorBanner(code: string): boolean {
  return BANNER_ERROR_CODES.includes(code);
}

/**
 * Configuration for retry behavior
 */
export const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffFactor: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
} as const;

/**
 * Map HTTP status codes to error codes and messages
 */
export function mapHttpError(
  status: number,
  responseData?: { error?: { message?: string } },
): AgentApiError {
  switch (status) {
    case 400:
      return new AgentApiError(
        ERROR_CODES.VALIDATION_ERROR,
        responseData?.error?.message || 'Invalid request. Please check your input.',
        status,
        false
      );
      
    case 401:
      return new AgentApiError(
        ERROR_CODES.UNAUTHORIZED,
        'Your session expired. Please log in again.',
        status,
        false
      );
      
    case 403:
      return new AgentApiError(
        ERROR_CODES.FORBIDDEN,
        'You do not have permission to perform this action.',
        status,
        false
      );
      
    case 404:
      return new AgentApiError(
        ERROR_CODES.NOT_FOUND,
        'The requested resource was not found.',
        status,
        false
      );
      
    case 410:
      return new AgentApiError(
        ERROR_CODES.PROPOSAL_EXPIRED,
        'This action expired. Please try again.',
        status,
        false
      );
      
    case 429:
      return new AgentApiError(
        ERROR_CODES.RATE_LIMIT,
        'Too many requests. Please wait a moment and try again.',
        status,
        true
      );
      
    case 500:
    case 502:
    case 503:
    case 504:
      return new AgentApiError(
        ERROR_CODES.SERVER_ERROR,
        'Something went wrong on our end. Please try again.',
        status,
        true
      );
      
    default:
      return new AgentApiError(
        ERROR_CODES.UNKNOWN,
        `An unexpected error occurred (${status}).`,
        status,
        (RETRY_CONFIG.retryableStatusCodes as readonly number[]).includes(status)
      );
  }
}

/**
 * Map network errors to AgentApiError
 */
export function mapNetworkError(error: Error): AgentApiError {
  if (error.name === 'AbortError') {
    return new AgentApiError(
      ERROR_CODES.ABORTED,
      'Request cancelled.',
      undefined,
      false
    );
  }
  
  if (error.message.includes('timeout')) {
    return new AgentApiError(
      ERROR_CODES.TIMEOUT,
      'Request timed out. Please try again.',
      undefined,
      true
    );
  }
  
  return new AgentApiError(
    ERROR_CODES.NETWORK_ERROR,
    'Network connection failed. Please check your internet and try again.',
    undefined,
    true
  );
}

/**
 * Turn anything thrown during a chat request into an AgentApiError, so the
 * chat never shows a raw technical message.
 */
export function toAgentApiError(error: unknown): AgentApiError {
  if (error instanceof AgentApiError) return error;
  if (error instanceof Error) return mapNetworkError(error);
  return new AgentApiError(
    ERROR_CODES.UNKNOWN,
    'Something went wrong. Please try again.',
    undefined,
    true
  );
}

/** True when the request was cancelled (for example the chat was closed). */
export function isAbortError(error: unknown): boolean {
  if (error instanceof AgentApiError) return error.code === ERROR_CODES.ABORTED;
  return error instanceof Error && error.name === 'AbortError';
}

/**
 * Determine if an error should be retried
 */
export function shouldRetry(error: AgentApiError, attempt: number): boolean {
  if (attempt >= RETRY_CONFIG.maxRetries) {
    return false;
  }
  
  // Never retry these
  if (([
    ERROR_CODES.ABORTED,
    ERROR_CODES.UNAUTHORIZED,
    ERROR_CODES.FORBIDDEN,
    ERROR_CODES.VALIDATION_ERROR,
  ] as ErrorCode[]).includes(error.code as ErrorCode)) {
    return false;
  }
  
  return error.retryable;
}

/**
 * Calculate retry delay with exponential backoff
 */
export function getRetryDelay(attempt: number): number {
  const delay = RETRY_CONFIG.baseDelay * Math.pow(RETRY_CONFIG.backoffFactor, attempt);
  return Math.min(delay, RETRY_CONFIG.maxDelay);
}

/**
 * User-friendly error message for display
 */
export function getErrorMessage(error: AgentApiError): string {
  return error.message;
}

/**
 * Check if error should show retry button
 */
export function isRetryable(error: AgentApiError): boolean {
  return error.retryable && !([
    ERROR_CODES.ABORTED,
    ERROR_CODES.UNAUTHORIZED,
    ERROR_CODES.FORBIDDEN,
  ] as ErrorCode[]).includes(error.code as ErrorCode);
}
