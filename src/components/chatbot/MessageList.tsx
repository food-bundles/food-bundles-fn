/**
 * MessageList
 *
 * Scrollable container for chat messages.
 * Auto-scrolls to bottom on new messages.
 */

"use client";

import React, { useEffect, useRef } from "react";
import { useChatbot } from "./ChatbotProvider";
import { MessageBubble } from "./MessageBubble";
import { ClarificationCard } from "./ClarificationCard";
import { ConfirmActionCard } from "./ConfirmActionCard";
import { LoginPrompt } from "./LoginPrompt";
import { ErrorBanner } from "./ErrorBanner";
import { Loader2 } from "lucide-react";

export function MessageList() {
  const {
    messages,
    status,
    currentClarification,
    currentProposal,
    loginRequired,
    error,
    sendMessage,
    reset,
  } = useChatbot();
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessageCountRef = useRef(messages.length);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > lastMessageCountRef.current) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
    lastMessageCountRef.current = messages.length;
  }, [messages.length]);

  // Initial scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  const isEmpty = messages.length === 0;
  const isLoading =
    status === "sending" ||
    status === "answering" ||
    status === "confirming" ||
    status === "executing";

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-y-auto px-4 py-4 space-y-4"
      role="log"
      aria-live="polite"
      aria-label="Chat messages"
    >
      {isEmpty && (
        <div className="flex flex-col items-center justify-center h-full text-center px-6">
          <div className="w-16 h-16 mb-4 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-blue-600 dark:text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            How can I help you today?
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 max-w-sm">
            Ask me about products, your cart, orders, or anything else!
          </p>
        </div>
      )}

      {/* Messages */}
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}

      {/* Active clarification */}
      {currentClarification && status === "clarifying" && (
        <ClarificationCard clarification={currentClarification} />
      )}

      {/* Active proposal */}
      {currentProposal && status === "awaitingConfirm" && (
        <ConfirmActionCard proposal={currentProposal} />
      )}

      {/* Login required */}
      {loginRequired && (
        <LoginPrompt
          message={loginRequired.message}
          resumeToken={loginRequired.resumeToken}
        />
      )}

      {/* Error banner */}
      {error && status === "error" && (
        <ErrorBanner
          error={error}
          onRetry={() => {
            // Retry with last user message
            const lastUserMessage = messages
              .filter((m) => m.role === "user")
              .pop();
            if (lastUserMessage) {
              sendMessage(lastUserMessage.content);
            }
          }}
          onDismiss={() => reset()}
        />
      )}

      {/* Loading indicator */}
      {isLoading && (
        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">
            {status === "sending" && "Thinking..."}
            {status === "answering" && "Processing answer..."}
            {status === "confirming" && "Confirming..."}
            {status === "executing" && "Executing action..."}
          </span>
        </div>
      )}
    </div>
  );
}
