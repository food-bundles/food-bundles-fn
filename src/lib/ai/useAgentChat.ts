/**
 * useAgentChat Hook
 *
 * State machine for agent chat conversations.
 * Handles: idle → sending → clarifying → awaitingConfirm → done/error
 *
 * Features:
 * - In-flight request guard (prevent duplicate sends)
 * - AbortController for cleanup on unmount
 * - Automatic retry on retryable errors
 * - Conversation state persistence in sessionStorage
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  ChatState,
  ChatMessage,
  AgentResponse,
  ProposalResponse,
  ClarificationResponse,
  ActionRequiredResponse,
  HandoffResponse,
  ErrorResponse,
} from "./types";
import { agentClient } from "./client";
import { isRetryable, getErrorMessage } from "./errors";
import {
  saveConversationId,
  getConversationId,
  clearConversationId,
  saveDraftMessage,
  getDraftMessage,
  clearDraftMessage,
  saveAnonToken,
  getAnonToken,
  clearAnonToken,
} from "./storage";
import { parseDataBlock, readFormBlock, readSuggestions } from "./validation";

/**
 * Generate UUID (browser-native)
 */
/**
 * Generate UUID (browser-native)
 */
function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older browsers
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

export interface UseAgentChatOptions {
  onProposalCreated?: (proposalId: string) => void;
  onLoginRequired?: (resumeToken: string) => void;
  onHandoff?: () => void;
  onError?: (error: Error) => void;
}

export function useAgentChat(options: UseAgentChatOptions = {}) {
  const [state, setState] = useState<ChatState>({
    status: "idle",
    conversationId: null,
    messages: [],
    currentClarification: null,
    currentProposal: null,
    error: null,
    loginRequired: null,
  });

  // In-flight guard
  const isProcessingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load persisted conversation ID on mount
  useEffect(() => {
    const savedConversationId = getConversationId();
    if (savedConversationId) {
      setState((prev) => ({ ...prev, conversationId: savedConversationId }));
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  /**
   * Add message to history
   */
  const addMessage = useCallback((message: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, message],
    }));
  }, []);

  /**
   * Handle agent response and update state
   */
  const handleAgentResponse = useCallback(
    (response: AgentResponse) => {
      switch (response.type) {
        case "message": {
          // Read-only operation with optional structured data
          const messageText = response.message || "";

          // Phase 1: Store data separately, NEVER embed in content
          const dataBlock = response.data
            ? parseDataBlock(response.data)
            : undefined;

          const assistantMessage: ChatMessage = {
            id: uuidv4(),
            role: "assistant",
            content: messageText, // Text ONLY
            timestamp: new Date(),
            data: dataBlock, // Structured data in separate field
            suggestions: readSuggestions(response.suggestions),
          };

          addMessage(assistantMessage);

          setState((prev) => ({
            ...prev,
            status: "idle",
            currentClarification: null,
            currentProposal: null,
            error: null,
          }));
          break;
        }

        case "form": {
          // Only a well-formed form block is shown; otherwise just the text
          const form = readFormBlock(response.form);
          addMessage({
            id: uuidv4(),
            role: "assistant",
            content: response.message || "",
            timestamp: new Date(),
            form,
            suggestions: readSuggestions(response.suggestions),
          });

          setState((prev) => ({
            ...prev,
            status: "idle",
            currentClarification: null,
            currentProposal: null,
            error: null,
          }));
          break;
        }

        case "proposal": {
          const proposal: ProposalResponse = response;
          const assistantMessage: ChatMessage = {
            id: uuidv4(),
            role: "assistant",
            content: proposal.message,
            timestamp: new Date(),
            proposal: proposal.proposal,
          };

          addMessage(assistantMessage);

          setState((prev) => ({
            ...prev,
            status: "awaitingConfirm",
            currentProposal: {
              proposalId: proposal.proposal.proposalId,
              toolId: proposal.proposal.toolId,
              summary: proposal.proposal.summary,
              params: proposal.proposal.params,
              expiresAt: new Date(proposal.proposal.expiresAt),
            },
            currentClarification: null,
            error: null,
          }));

          options.onProposalCreated?.(proposal.proposal.proposalId);
          break;
        }

        case "clarification": {
          const clarification: ClarificationResponse = response;
          const assistantMessage: ChatMessage = {
            id: uuidv4(),
            role: "assistant",
            content: clarification.message,
            timestamp: new Date(),
            clarification: clarification.clarification
              ? {
                  ...clarification.clarification,
                  conversationId: clarification.conversationId,
                }
              : undefined,
          };

          addMessage(assistantMessage);

          setState((prev) => ({
            ...prev,
            status: "clarifying",
            conversationId: clarification.conversationId,
            currentClarification: clarification.clarification
              ? {
                  conversationId: clarification.conversationId,
                  question: clarification.clarification.question,
                  fieldName: clarification.clarification.fieldName,
                  options: clarification.clarification.options,
                }
              : null,
            currentProposal: null,
            error: null,
          }));

          // Save conversation ID
          saveConversationId(clarification.conversationId);
          break;
        }

        case "action_required": {
          const actionRequired: ActionRequiredResponse = response;
          const systemMessage: ChatMessage = {
            id: uuidv4(),
            role: "system",
            content: actionRequired.action.message,
            timestamp: new Date(),
            loginRequired: {
              resumeToken: actionRequired.action.resumeToken,
            },
          };

          addMessage(systemMessage);

          setState((prev) => ({
            ...prev,
            status: "idle",
            loginRequired: {
              resumeToken: actionRequired.action.resumeToken,
              message: actionRequired.action.message,
            },
            error: null,
          }));

          options.onLoginRequired?.(actionRequired.action.resumeToken);
          break;
        }

        case "handoff": {
          const handoff: HandoffResponse = response;
          const systemMessage: ChatMessage = {
            id: uuidv4(),
            role: "system",
            content: handoff.message,
            timestamp: new Date(),
            handoff: {
              conversationId: handoff.conversationId,
            },
          };

          addMessage(systemMessage);

          setState((prev) => ({
            ...prev,
            status: "handoff",
            currentClarification: null,
            currentProposal: null,
            error: null,
          }));

          options.onHandoff?.();
          break;
        }

        case "error": {
          const errorResponse: ErrorResponse = response;
          const errorMessage: ChatMessage = {
            id: uuidv4(),
            role: "system",
            content: errorResponse.error.message,
            timestamp: new Date(),
            error: {
              code: errorResponse.error.code,
              message: errorResponse.error.message,
              retryable: false,
            },
          };

          addMessage(errorMessage);

          setState((prev) => ({
            ...prev,
            status: "error",
            error: {
              code: errorResponse.error.code,
              message: errorResponse.error.message,
              retryable: false,
            },
          }));

          options.onError?.(new Error(errorResponse.error.message));
          break;
        }
      }
    },
    [addMessage, options],
  );

  /**
   * Send message to agent
   */
  const sendMessage = useCallback(
    async (message: string) => {
      // Guard: prevent duplicate sends
      if (isProcessingRef.current) {
        console.warn(
          "[useAgentChat] Request already in flight, ignoring duplicate send",
        );
        return;
      }

      if (!message.trim()) {
        return;
      }

      // Clear any existing errors
      setState((prev) => ({
        ...prev,
        status: "sending",
        error: null,
        loginRequired: null,
      }));

      // Add user message
      const userMessage: ChatMessage = {
        id: uuidv4(),
        role: "user",
        content: message.trim(),
        timestamp: new Date(),
      };
      addMessage(userMessage);

      // Clear draft
      clearDraftMessage();

      // Create abort controller
      abortControllerRef.current = new AbortController();
      isProcessingRef.current = true;

      try {
        const response = await agentClient.sendMessage(
          {
            message: message.trim(),
            conversationId: state.conversationId || undefined,
            anonToken: getAnonToken() || undefined,
          },
          abortControllerRef.current.signal,
        );

        // F1: Save anonToken if provided (first message for guests)
        const anonToken = (response as { anonToken?: unknown }).anonToken;
        if (typeof anonToken === "string" && anonToken) {
          saveAnonToken(anonToken);
        }

        handleAgentResponse(response);
      } catch (error: any) {
        // Aborted - user closed chat
        if (error.name === "AbortError") {
          setState((prev) => ({ ...prev, status: "idle" }));
          return;
        }

        // Network/API error
        const errorMessage = getErrorMessage(error);
        const retryable = isRetryable(error);

        const errorMsg: ChatMessage = {
          id: uuidv4(),
          role: "system",
          content: errorMessage,
          timestamp: new Date(),
          error: {
            code: error.code || "UNKNOWN",
            message: errorMessage,
            retryable,
          },
        };

        addMessage(errorMsg);

        setState((prev) => ({
          ...prev,
          status: "error",
          error: {
            code: error.code || "UNKNOWN",
            message: errorMessage,
            retryable,
          },
        }));

        options.onError?.(error);
      } finally {
        isProcessingRef.current = false;
        abortControllerRef.current = null;
      }
    },
    [state.conversationId, addMessage, handleAgentResponse, options],
  );

  /**
   * Send event to agent (e.g., add_to_cart, form_done)
   */
  const sendEvent = useCallback(
    async (eventType: string, eventData?: any, displayMessage?: string) => {
      // Guard: prevent duplicate sends
      if (isProcessingRef.current) {
        console.warn(
          "[useAgentChat] Request already in flight, ignoring duplicate send",
        );
        return;
      }

      // Clear any existing errors
      setState((prev) => ({
        ...prev,
        status: "sending",
        error: null,
        loginRequired: null,
      }));

      // Add user message if display message provided
      if (displayMessage) {
        const userMessage: ChatMessage = {
          id: uuidv4(),
          role: "user",
          content: displayMessage,
          timestamp: new Date(),
        };
        addMessage(userMessage);
      }

      // Create abort controller
      abortControllerRef.current = new AbortController();
      isProcessingRef.current = true;

      try {
        const response = await agentClient.sendMessage(
          {
            message: displayMessage || `[Event: ${eventType}]`,
            conversationId: state.conversationId || undefined,
            event: {
              type: eventType as any,
              data: eventData,
            },
            anonToken: getAnonToken() || undefined,
          },
          abortControllerRef.current.signal,
        );

        // F1: Save anonToken if provided
        const anonToken = (response as { anonToken?: unknown }).anonToken;
        if (typeof anonToken === "string" && anonToken) {
          saveAnonToken(anonToken);
        }

        handleAgentResponse(response);
      } catch (error: any) {
        // Aborted - user closed chat
        if (error.name === "AbortError") {
          setState((prev) => ({ ...prev, status: "idle" }));
          return;
        }

        // Network/API error
        const errorMessage = getErrorMessage(error);
        const retryable = isRetryable(error);

        const errorMsg: ChatMessage = {
          id: uuidv4(),
          role: "system",
          content: errorMessage,
          timestamp: new Date(),
          error: {
            code: error.code || "UNKNOWN",
            message: errorMessage,
            retryable,
          },
        };

        addMessage(errorMsg);

        setState((prev) => ({
          ...prev,
          status: "error",
          error: {
            code: error.code || "UNKNOWN",
            message: errorMessage,
            retryable,
          },
        }));

        options.onError?.(error);
      } finally {
        isProcessingRef.current = false;
        abortControllerRef.current = null;
      }
    },
    [state.conversationId, addMessage, handleAgentResponse, options],
  );

  /**
   * Confirm a proposal
   */
  const confirmProposal = useCallback(
    async (idempotencyKey?: string) => {
      if (!state.currentProposal) {
        console.warn("[useAgentChat] No proposal to confirm");
        return { success: false, error: "No proposal to confirm" };
      }

      // Guard
      if (isProcessingRef.current) {
        console.warn("[useAgentChat] Request already in flight");
        return { success: false, error: "Request in progress" };
      }

      // Check expiry
      if (new Date() > state.currentProposal.expiresAt) {
        setState((prev) => ({
          ...prev,
          status: "error",
          error: {
            code: "PROPOSAL_EXPIRED",
            message: "This action has expired. Please try again.",
            retryable: false,
          },
          currentProposal: null,
        }));
        return { success: false, error: "Proposal expired" };
      }

      setState((prev) => ({ ...prev, status: "confirming" }));

      // Create abort controller
      abortControllerRef.current = new AbortController();
      isProcessingRef.current = true;

      // Generate idempotency key if not provided
      const key = idempotencyKey || uuidv4();

      try {
        setState((prev) => ({ ...prev, status: "executing" }));

        const response = await agentClient.confirmAction(
          state.currentProposal.proposalId,
          key,
          abortControllerRef.current.signal,
        );

        if (response.success) {
          // Success
          const successMessage: ChatMessage = {
            id: uuidv4(),
            role: "assistant",
            content: response.data.summary || "Action completed successfully!",
            timestamp: new Date(),
          };
          addMessage(successMessage);

          setState((prev) => ({
            ...prev,
            status: "idle",
            currentProposal: null,
            error: null,
          }));

          return { success: true, data: response.data };
        } else {
          // Backend returned error
          const errorMessage: ChatMessage = {
            id: uuidv4(),
            role: "system",
            content: response.error.message,
            timestamp: new Date(),
            error: {
              code: response.error.code,
              message: response.error.message,
              retryable: false,
            },
          };
          addMessage(errorMessage);

          setState((prev) => ({
            ...prev,
            status: "error",
            error: {
              code: response.error.code,
              message: response.error.message,
              retryable: false,
            },
            currentProposal: null,
          }));

          return { success: false, error: response.error.message };
        }
      } catch (error: any) {
        // Network error
        const errorMessage = getErrorMessage(error);
        const retryable = isRetryable(error);

        const errorMsg: ChatMessage = {
          id: uuidv4(),
          role: "system",
          content: errorMessage,
          timestamp: new Date(),
          error: {
            code: error.code || "UNKNOWN",
            message: errorMessage,
            retryable,
          },
        };
        addMessage(errorMsg);

        setState((prev) => ({
          ...prev,
          status: "error",
          error: {
            code: error.code || "UNKNOWN",
            message: errorMessage,
            retryable,
          },
        }));

        return { success: false, error: errorMessage };
      } finally {
        isProcessingRef.current = false;
        abortControllerRef.current = null;
      }
    },
    [state.currentProposal, addMessage],
  );

  /**
   * Cancel a proposal
   */
  const cancelProposal = useCallback(
    async (reason?: string) => {
      if (!state.currentProposal) {
        return;
      }

      setState((prev) => ({ ...prev, status: "idle", currentProposal: null }));

      // Fire and forget - don't wait for response
      agentClient
        .cancelAction(state.currentProposal.proposalId, reason)
        .catch((err) => {
          console.warn("[useAgentChat] Cancel failed:", err);
        });
    },
    [state.currentProposal],
  );

  /**
   * Cancel clarification conversation
   */
  const cancelClarification = useCallback(async () => {
    if (!state.currentClarification) {
      return;
    }

    setState((prev) => ({
      ...prev,
      status: "idle",
      currentClarification: null,
      conversationId: null,
    }));

    clearConversationId();

    // Fire and forget
    agentClient
      .cancelConversation(state.currentClarification.conversationId)
      .catch((err) => {
        console.warn("[useAgentChat] Cancel conversation failed:", err);
      });
  }, [state.currentClarification]);

  /**
   * Reset conversation
   */
  const reset = useCallback(() => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    setState({
      status: "idle",
      conversationId: null,
      messages: [],
      currentClarification: null,
      currentProposal: null,
      error: null,
      loginRequired: null,
    });

    clearConversationId();
    clearDraftMessage();
  }, []);

  /**
   * Save draft message
   */
  const setDraft = useCallback((message: string) => {
    saveDraftMessage(message);
  }, []);

  /**
   * Load draft message
   */
  const loadDraft = useCallback(() => {
    return getDraftMessage();
  }, []);

  /**
   * F1: Load conversation messages
   */
  const loadConversation = useCallback(
    async (conversationId: string) => {
      try {
        const response = await agentClient.getConversationMessages(
          conversationId,
          30,
          undefined,
          getAnonToken() || undefined,
        );

        // Convert to ChatMessage format
        const loadedMessages: ChatMessage[] = response.messages.map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          timestamp: new Date(msg.createdAt),
          data: msg.data,
        }));

        setState((prev) => ({
          ...prev,
          conversationId,
          messages: loadedMessages,
          status: "idle",
        }));

        saveConversationId(conversationId);
      } catch (error: any) {
        console.error("[useAgentChat] Failed to load conversation:", error);
        // Don't show error to user, just start fresh
        reset();
      }
    },
    [reset],
  );

  /**
   * F1: Start new conversation (clear current)
   */
  const startNewConversation = useCallback(() => {
    reset();
  }, [reset]);

  return {
    // State
    status: state.status,
    messages: state.messages,
    conversationId: state.conversationId,
    currentClarification: state.currentClarification,
    currentProposal: state.currentProposal,
    error: state.error,
    loginRequired: state.loginRequired,
    isProcessing: isProcessingRef.current,

    // Actions
    sendMessage,
    sendEvent,
    confirmProposal,
    cancelProposal,
    cancelClarification,
    reset,
    setDraft,
    loadDraft,
    loadConversation,
    startNewConversation,
  };
}
