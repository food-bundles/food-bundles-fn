/**
 * AI Agent API Client
 * 
 * Typed fetch wrapper for /api/ai/agent endpoints.
 * Uses the app's existing backend URL and auth cookie mechanism.
 */

import {
  AgentRequest,
  AgentResponse,
  ConfirmActionRequest,
  ConfirmActionResponse,
  CancelActionResponse,
  CancelConversationResponse,
  HttpErrorResponse,
} from './types';
import { mapHttpError, mapNetworkError, shouldRetry, getRetryDelay } from './errors';
import { AgentApiError } from './types';

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.foodbundles.rw';
const AGENT_PATH = '/api/ai/agent';
const DEFAULT_TIMEOUT = 20000; // 20 seconds

/**
 * Agent API Client
 */
export class AgentClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = API_BASE, timeout: number = DEFAULT_TIMEOUT) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  /**
   * POST /api/ai/agent
   * 
   * Send a message to the agent (new or continuing conversation).
   */
  async sendMessage(request: AgentRequest, signal?: AbortSignal): Promise<AgentResponse> {
    return this.fetchWithRetry<AgentResponse>(
      `${AGENT_PATH}`,
      {
        method: 'POST',
        body: JSON.stringify(request),
        signal,
      },
      0
    );
  }

  /**
   * POST /api/ai/agent/actions/:proposalId/confirm
   * 
   * Confirm and execute a proposal.
   */
  async confirmAction(
    proposalId: string,
    idempotencyKey: string,
    signal?: AbortSignal
  ): Promise<ConfirmActionResponse> {
    return this.fetchWithRetry<ConfirmActionResponse>(
      `${AGENT_PATH}/actions/${proposalId}/confirm`,
      {
        method: 'POST',
        body: JSON.stringify({ idempotencyKey }),
        signal,
      },
      0
    );
  }

  /**
   * POST /api/ai/agent/actions/:proposalId/cancel
   * 
   * Cancel a proposal.
   */
  async cancelAction(
    proposalId: string,
    reason?: string,
    signal?: AbortSignal
  ): Promise<CancelActionResponse> {
    return this.fetchWithRetry<CancelActionResponse>(
      `${AGENT_PATH}/actions/${proposalId}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
        signal,
      },
      0
    );
  }

  /**
   * DELETE /api/ai/agent/conversations/:conversationId
   * 
   * Cancel an active clarification conversation.
   */
  async cancelConversation(
    conversationId: string,
    signal?: AbortSignal
  ): Promise<CancelConversationResponse> {
    return this.fetchWithRetry<CancelConversationResponse>(
      `${AGENT_PATH}/conversations/${conversationId}`,
      {
        method: 'DELETE',
        signal,
      },
      0
    );
  }

  /**
   * Fetch with automatic retry and error mapping
   */
  private async fetchWithRetry<T>(
    path: string,
    options: RequestInit,
    attempt: number
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;

    // Create abort controller for timeout
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), this.timeout);

    // Combine timeout signal with user signal
    const userSignal = options.signal;
    const combinedSignal = this.combineSignals([
      timeoutController.signal,
      userSignal,
    ]);

    const fetchOptions: RequestInit = {
      ...options,
      signal: combinedSignal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // Send auth-token cookie
    };

    try {
      const response = await fetch(url, fetchOptions);
      clearTimeout(timeoutId);

      // Parse response body
      const data = await response.json();

      // Handle non-200 responses
      if (!response.ok) {
        const errorData = data as HttpErrorResponse;
        const error = mapHttpError(response.status, errorData);

        // Retry if applicable
        if (shouldRetry(error, attempt)) {
          const delay = getRetryDelay(attempt);
          await this.sleep(delay);
          return this.fetchWithRetry<T>(path, options, attempt + 1);
        }

        throw error;
      }

      // Success - return parsed data
      return data as T;
    } catch (error) {
      clearTimeout(timeoutId);

      // Network error (timeout, abort, offline)
      if (error instanceof Error && error.name !== 'AgentApiError') {
        const networkError = mapNetworkError(error);

        // Retry if applicable
        if (shouldRetry(networkError, attempt)) {
          const delay = getRetryDelay(attempt);
          await this.sleep(delay);
          return this.fetchWithRetry<T>(path, options, attempt + 1);
        }

        throw networkError;
      }

      // Already an AgentApiError
      throw error;
    }
  }

  /**
   * Combine multiple abort signals
   */
  private combineSignals(signals: (AbortSignal | undefined)[]): AbortSignal {
    const controller = new AbortController();
    const activeSignals = signals.filter((s): s is AbortSignal => s !== undefined);

    for (const signal of activeSignals) {
      if (signal.aborted) {
        controller.abort();
        break;
      }
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    return controller.signal;
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Default singleton instance
 */
export const agentClient = new AgentClient();

/**
 * Convenience exports for direct use
 */
export const sendMessage = agentClient.sendMessage.bind(agentClient);
export const confirmAction = agentClient.confirmAction.bind(agentClient);
export const cancelAction = agentClient.cancelAction.bind(agentClient);
export const cancelConversation = agentClient.cancelConversation.bind(agentClient);
