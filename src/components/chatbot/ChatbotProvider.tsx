/**
 * ChatbotProvider
 *
 * Context provider for AI agent chatbot.
 * Wraps useAgentChat hook and exposes simple API for components.
 */

"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { useAgentChat, UseAgentChatOptions } from "@/lib/ai/useAgentChat";
import { ChatEventType, ChatMessage, ChatStatus } from "@/lib/ai/types";
import { useAuth } from "@/app/contexts/auth-context";
import { useCart } from "@/app/contexts/cart-context";
import {
  isNativeChatEnabled,
  getResumeToken,
  clearResumeToken,
  getConversationId,
  getAnonToken,
  clearAnonToken,
  saveResumeToken,
} from "@/lib/ai/storage";
import { useRouter } from "next/navigation";
import { agentClient } from "@/lib/ai/client";

interface ChatbotContextType {
  // State
  isOpen: boolean;
  status: ChatStatus;
  messages: ChatMessage[];
  conversationId: string | null;
  currentClarification: ReturnType<typeof useAgentChat>["currentClarification"];
  currentProposal: ReturnType<typeof useAgentChat>["currentProposal"];
  error: ReturnType<typeof useAgentChat>["error"];
  loginRequired: ReturnType<typeof useAgentChat>["loginRequired"];
  isProcessing: boolean;
  isEnabled: boolean;

  // Actions
  open: (options?: { prefill?: string }) => void;
  close: () => void;
  sendMessage: (message: string) => Promise<void>;
  sendEvent: (
    eventType: ChatEventType,
    eventData?: Record<string, unknown>,
    displayMessage?: string,
  ) => Promise<void>;
  confirmProposal: (
    idempotencyKey?: string,
  ) => Promise<{ success: boolean; error?: string; data?: unknown }>;
  cancelProposal: (reason?: string) => Promise<void>;
  cancelClarification: () => Promise<void>;
  reset: () => void;
  setDraft: (message: string) => void;
  loadDraft: () => string | null;
  startNewConversation: () => void; // F1
}

const ChatbotContext = createContext<ChatbotContextType | undefined>(undefined);

interface ChatbotProviderProps {
  children: React.ReactNode;
}

export function ChatbotProvider({ children }: ChatbotProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const { refreshCart } = useCart();

  // Check if native chat is enabled
  const isEnabled = isNativeChatEnabled();

  // Options for useAgentChat
  const options: UseAgentChatOptions = {
    onProposalCreated: useCallback((proposalId: string) => {
      console.log("[Chatbot] Proposal created:", proposalId);
    }, []),

    onLoginRequired: useCallback((resumeToken: string) => {
      // Save resume token for post-login restoration
      saveResumeToken(resumeToken);

      // Note: Don't auto-redirect here - show LoginPrompt component
      // The component will handle the redirect when user clicks button
    }, []),

    onHandoff: useCallback(() => {
      console.log("[Chatbot] Handoff to native app");
    }, []),

    onError: useCallback((error: Error) => {
      console.error("[Chatbot] Error:", error);
    }, []),
  };

  const agentChat = useAgentChat(options);

  /**
   * F1: Restore conversation on mount
   */
  useEffect(() => {
    if (typeof window === "undefined") return;

    const savedConversationId = getConversationId();
    if (savedConversationId && agentChat.messages.length === 0) {
      // Load the conversation
      agentChat.loadConversation(savedConversationId);
    }
  }, []);

  /**
   * F1: Claim guest conversation after login
   */
  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;

    const anonToken = getAnonToken();
    const conversationId = getConversationId();

    if (anonToken && conversationId) {
      // User just logged in and has a guest conversation - claim it
      agentClient
        .claimConversation({ conversationId, anonToken })
        .then(() => {
          console.log("[Chatbot] Conversation claimed successfully");
          clearAnonToken(); // Clear the anon token after successful claim
        })
        .catch((error) => {
          console.error("[Chatbot] Failed to claim conversation:", error);
          // Don't block the user, just log the error
        });
    }
  }, [isAuthenticated]);

  /**
   * Check for pending action resume after login
   */
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check if we just returned from login with ai-resume flag
    const urlParams = new URLSearchParams(window.location.search);
    const shouldResume = urlParams.get("ai-resume") === "true";

    if (shouldResume && isAuthenticated) {
      const resumeToken = getResumeToken();
      if (resumeToken) {
        // Clear the resume flag from URL
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("ai-resume");
        window.history.replaceState({}, "", newUrl);

        // Clear the resume token
        clearResumeToken();

        // Open chat and send resume message
        setIsOpen(true);
        setTimeout(() => {
          agentChat.sendMessage(`[Resume action: ${resumeToken}]`);
        }, 500);
      }
    }
  }, [isAuthenticated, agentChat]);

  /**
   * Open chatbot
   */
  const open = useCallback(
    (openOptions?: { prefill?: string }) => {
      if (!isEnabled) {
        console.warn("[Chatbot] Native chat disabled");
        return;
      }

      setIsOpen(true);

      // Auto-send prefilled message if provided
      if (openOptions?.prefill) {
        // Small delay to let UI render
        setTimeout(() => {
          agentChat.sendMessage(openOptions.prefill!);
        }, 100);
      }
    },
    [isEnabled, agentChat],
  );

  /**
   * Close chatbot
   */
  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  /**
   * Send message. A typed order ("order 3kg rice") adds to the cart straight
   * away for signed-in users, so the site's cart is refreshed after it.
   * Guests have no cart to refresh.
   */
  const sendMessage = useCallback(
    async (message: string) => {
      await agentChat.sendMessage(message);
      if (isAuthenticated) await refreshCart(true); // silent refresh
    },
    [agentChat, isAuthenticated, refreshCart],
  );

  /**
   * Send event. The Add button adds to the cart straight away for signed-in
   * users (guests get a sign-in prompt), and signing in inside the chat adds
   * the item the guest chose, so both refresh the site's cart.
   */
  const sendEvent = useCallback(
    async (
      eventType: ChatEventType,
      eventData?: Record<string, unknown>,
      displayMessage?: string,
    ) => {
      await agentChat.sendEvent(eventType, eventData, displayMessage);
      // Right after an in-chat sign-in, isAuthenticated here can still be stale
      const justSignedIn = eventType === "form_done" && eventData?.formId === "login";
      if ((eventType === "add_to_cart" && isAuthenticated) || justSignedIn) {
        await refreshCart(true); // silent refresh
      }
    },
    [agentChat, isAuthenticated, refreshCart],
  );

  /**
   * Confirm proposal (wraps agentChat with cart refresh)
   */
  const confirmProposal = useCallback(
    async (idempotencyKey?: string) => {
      const result = await agentChat.confirmProposal(idempotencyKey);

      // Refresh cart if action succeeded and tool affects cart
      if (result.success && agentChat.currentProposal) {
        const cartTools = [
          "cart.add_item",
          "cart.update_quantity",
          "cart.remove_item",
        ];
        if (cartTools.includes(agentChat.currentProposal.toolId)) {
          // Refresh cart to show updated items
          await refreshCart(true); // silent refresh
        }
      }

      return result;
    },
    [agentChat, refreshCart],
  );

  /**
   * Cancel proposal
   */
  const cancelProposal = useCallback(
    async (reason?: string) => {
      await agentChat.cancelProposal(reason);
    },
    [agentChat],
  );

  /**
   * Cancel clarification
   */
  const cancelClarification = useCallback(async () => {
    await agentChat.cancelClarification();
  }, [agentChat]);

  /**
   * Reset conversation
   */
  const reset = useCallback(() => {
    agentChat.reset();
  }, [agentChat]);

  /**
   * Save draft
   */
  const setDraft = useCallback(
    (message: string) => {
      agentChat.setDraft(message);
    },
    [agentChat],
  );

  /**
   * Load draft
   */
  const loadDraft = useCallback(() => {
    return agentChat.loadDraft();
  }, [agentChat]);

  /**
   * F1: Start new conversation
   */
  const startNewConversation = useCallback(() => {
    agentChat.startNewConversation();
  }, [agentChat]);

  const value: ChatbotContextType = {
    // State
    isOpen,
    status: agentChat.status,
    messages: agentChat.messages,
    conversationId: agentChat.conversationId,
    currentClarification: agentChat.currentClarification,
    currentProposal: agentChat.currentProposal,
    error: agentChat.error,
    loginRequired: agentChat.loginRequired,
    isProcessing: agentChat.isProcessing,
    isEnabled,

    // Actions
    open,
    close,
    sendMessage,
    sendEvent,
    confirmProposal,
    cancelProposal,
    cancelClarification,
    reset,
    setDraft,
    loadDraft,
    startNewConversation,
  };

  return (
    <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>
  );
}

/**
 * Hook to access chatbot context
 */
export function useChatbot() {
  const context = useContext(ChatbotContext);
  if (context === undefined) {
    throw new Error("useChatbot must be used within a ChatbotProvider");
  }
  return context;
}
