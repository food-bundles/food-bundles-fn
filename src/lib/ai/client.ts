/**
 * AI Agent API Client
 *
 * Typed wrapper for /api/ai/agent endpoints.
 * Uses the app's existing axios client for consistency.
 */

import {
  AgentRequest,
  AgentResponse,
  ConfirmActionRequest,
  ConfirmActionResponse,
  CancelActionResponse,
  CancelConversationResponse,
  HttpErrorResponse,
} from "./types";
import {
  mapHttpError,
  mapNetworkError,
  shouldRetry,
  getRetryDelay,
} from "./errors";
import { AgentApiError } from "./types";
import createAxiosClient from "@/app/hooks/axiosClient";
import { AxiosError } from "axios";

const AGENT_PATH = "/api/ai/agent";

/**
 * Agent API Client
 */
export class AgentClient {
  private axios = createAxiosClient();

  /**
   * POST /api/ai/agent
   *
   * Send a message to the agent (new or continuing conversation).
   */
  async sendMessage(
    request: AgentRequest,
    signal?: AbortSignal,
  ): Promise<AgentResponse> {
    return this.requestWithRetry<AgentResponse>(
      () => this.axios.post(`${AGENT_PATH}`, request, { signal }),
      0,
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
    signal?: AbortSignal,
  ): Promise<ConfirmActionResponse> {
    return this.requestWithRetry<ConfirmActionResponse>(
      () =>
        this.axios.post(
          `${AGENT_PATH}/actions/${proposalId}/confirm`,
          { idempotencyKey },
          { signal },
        ),
      0,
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
    signal?: AbortSignal,
  ): Promise<CancelActionResponse> {
    return this.requestWithRetry<CancelActionResponse>(
      () =>
        this.axios.post(
          `${AGENT_PATH}/actions/${proposalId}/cancel`,
          { reason },
          { signal },
        ),
      0,
    );
  }

  /**
   * DELETE /api/ai/agent/conversations/:conversationId
   *
   * Cancel an active clarification conversation.
   */
  async cancelConversation(
    conversationId: string,
    signal?: AbortSignal,
  ): Promise<CancelConversationResponse> {
    return this.requestWithRetry<CancelConversationResponse>(
      () =>
        this.axios.delete(`${AGENT_PATH}/conversations/${conversationId}`, {
          signal,
        }),
      0,
    );
  }

  /**
   * Request with automatic retry and error mapping
   */
  private async requestWithRetry<T>(
    requestFn: () => Promise<{ data: T }>,
    attempt: number,
  ): Promise<T> {
    try {
      const response = await requestFn();
      return response.data;
    } catch (error: any) {
      // Abort error
      if (error.name === "AbortError" || error.code === "ERR_CANCELED") {
        const abortError = new AgentApiError(
          "ABORTED",
          "Request cancelled.",
          undefined,
          false,
        );
        throw abortError;
      }

      // Axios error with response
      if (error.response) {
        const axiosError = error as AxiosError<HttpErrorResponse>;
        const mappedError = mapHttpError(
          axiosError.response!.status,
          axiosError.response!.data,
        );

        // Retry if applicable
        if (shouldRetry(mappedError, attempt)) {
          const delay = getRetryDelay(attempt);
          await this.sleep(delay);
          return this.requestWithRetry<T>(requestFn, attempt + 1);
        }

        throw mappedError;
      }

      // Network error (no response)
      const networkError = mapNetworkError(error);

      // Retry if applicable
      if (shouldRetry(networkError, attempt)) {
        const delay = getRetryDelay(attempt);
        await this.sleep(delay);
        return this.requestWithRetry<T>(requestFn, attempt + 1);
      }

      throw networkError;
    }
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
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
export const cancelConversation =
  agentClient.cancelConversation.bind(agentClient);
