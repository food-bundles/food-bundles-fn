/**
 * MessageList
 *
 * Scrollable container for chat messages.
 * F2: Smart scrolling - scroll to TOP of new assistant message, not bottom.
 * User messages and typing indicator scroll to bottom.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { useChatbot } from "./ChatbotProvider";
import { MessageBubble } from "./MessageBubble";
import { ClarificationCard } from "./ClarificationCard";
import { ConfirmActionCard } from "./ConfirmActionCard";
import { LoginPrompt } from "./LoginPrompt";
import { ErrorBanner } from "./ErrorBanner";
import { Loader2, ChevronDown } from "lucide-react";
import "@/styles/chatbot-tokens.css";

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
  const lastAssistantMessageRef = useRef<HTMLDivElement>(null);
  const userScrolledRef = useRef(false);
  const [showNewReplyPill, setShowNewReplyPill] = useState(false);

  // Detect user scroll
  const handleScroll = () => {
    if (!scrollRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;

    // If user scrolled up, mark it
    if (!isNearBottom) {
      userScrolledRef.current = true;
    } else {
      userScrolledRef.current = false;
      setShowNewReplyPill(false);
    }
  };

  // F2: Smart scroll behavior
  useEffect(() => {
    // No new messages
    if (messages.length === lastMessageCountRef.current) {
      return;
    }

    const newMessages = messages.slice(lastMessageCountRef.current);
    const hasNewAssistant = newMessages.some((m) => m.role === "assistant");
    const hasNewUser = newMessages.some((m) => m.role === "user");

    // User sent a message - always scroll to bottom
    if (hasNewUser) {
      userScrolledRef.current = false;
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
      lastMessageCountRef.current = messages.length;
      return;
    }

    // Assistant replied
    if (hasNewAssistant) {
      // If user scrolled up, show pill instead of auto-scrolling
      if (userScrolledRef.current) {
        setShowNewReplyPill(true);
        lastMessageCountRef.current = messages.length;
        return;
      }

      // Scroll to TOP of new assistant message
      // Wait for DOM update
      setTimeout(() => {
        if (lastAssistantMessageRef.current) {
          lastAssistantMessageRef.current.scrollIntoView({
            behavior: "smooth",
            block: "start", // TOP of message, not bottom
          });
        }
      }, 100);
    }

    lastMessageCountRef.current = messages.length;
  }, [messages.length, messages]);

  // Loading indicator at bottom - scroll to it
  useEffect(() => {
    if (
      status === "sending" ||
      status === "answering" ||
      status === "confirming" ||
      status === "executing"
    ) {
      if (!userScrolledRef.current) {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }
    }
  }, [status]);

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

  // Find last assistant message index for ref
  let lastAssistantIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "assistant") {
      lastAssistantIndex = i;
      break;
    }
  }

  const scrollToBottom = () => {
    userScrolledRef.current = false;
    setShowNewReplyPill(false);
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  };

  return (
    <>
      <div
        ref={scrollRef}
        className="h-full overflow-y-auto px-4 py-4 space-y-4"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        onScroll={handleScroll}
      >
        {isEmpty && (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div
              className="w-16 h-16 mb-4 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "var(--chatbot-green-tint)" }}
            >
              <svg
                className="w-8 h-8"
                style={{ color: "var(--chatbot-brand-green)" }}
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
            <h3
              className="font-semibold mb-2"
              style={{
                fontSize: "var(--chatbot-text-20)",
                color: "var(--chatbot-ink)",
              }}
            >
              Welcome! How can I help you today?
            </h3>
            <p
              className="max-w-sm mb-6"
              style={{
                fontSize: "var(--chatbot-text-15)",
                color: "var(--chatbot-muted)",
              }}
            >
              Browse products, check your cart, track orders, or ask me
              anything!
            </p>

            {/* Phase 5: Greeting chips - 4 tappable suggestions */}
            <div className="flex flex-wrap gap-2 justify-center max-w-sm">
              {[
                "Browse products",
                "View my cart",
                "My orders",
                "How do I get access?",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => sendMessage(suggestion)}
                  className="px-4 py-2 rounded-[var(--chatbot-radius-12)] border transition-all"
                  style={{
                    fontSize: "var(--chatbot-text-15)",
                    fontWeight: "var(--chatbot-weight-semibold)",
                    backgroundColor: "var(--chatbot-brand-green)",
                    borderColor: "var(--chatbot-brand-green)",
                    color: "white",
                    minHeight: "var(--chatbot-tap-min)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor =
                      "var(--chatbot-green-dark)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor =
                      "var(--chatbot-brand-green)";
                  }}
                  type="button"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((message, index) => {
          const isLastAssistant = index === lastAssistantIndex;
          return (
            <div
              key={message.id}
              ref={isLastAssistant ? lastAssistantMessageRef : null}
            >
              <MessageBubble message={message} />
            </div>
          );
        })}

        {/* Active clarification */}
        {currentClarification && status === "clarifying" && (
          <ClarificationCard clarification={currentClarification} />
        )}

        {/* Active proposal */}
        {currentProposal && status === "awaitingConfirm" && (
          <ConfirmActionCard proposal={currentProposal} />
        )}

        {/* Phase 3: Removed duplicate login/error renders - they're already in message stream */}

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

      {/* F2: New reply pill - shown when content is below fold */}
      {showNewReplyPill && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-full shadow-lg flex items-center gap-2 transition-all hover:scale-105"
          style={{
            backgroundColor: "var(--chatbot-brand-green)",
            color: "white",
            fontSize: "var(--chatbot-text-13)",
            fontWeight: "var(--chatbot-weight-semibold)",
            zIndex: 10,
          }}
          type="button"
        >
          <ChevronDown className="w-4 h-4" strokeWidth={2} />
          <span>New reply</span>
        </button>
      )}
    </>
  );
}
