/**
 * ChatWindow
 *
 * Main chat modal container.
 * Full screen on mobile, floating panel on desktop.
 */

"use client";

import React, { useEffect, useRef } from "react";
import { useChatbot } from "./ChatbotProvider";
import { X, Minimize2, Plus } from "lucide-react";
import { MessageList } from "./MessageList";
import { Composer } from "./Composer";
import "@/styles/chatbot-tokens.css";

export function ChatWindow() {
  const { isOpen, isEnabled, close, startNewConversation, messages } =
    useChatbot();
  const windowRef = useRef<HTMLDivElement>(null);

  // Focus trap and escape key handling
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, close]);

  // Don't render if disabled or closed
  if (!isEnabled || !isOpen) {
    return null;
  }

  return (
    <>
      {/* Overlay (mobile only) */}
      <div
        className="fixed inset-0 bg-black/50 z-40 md:hidden"
        onClick={close}
        aria-hidden="true"
      />

      {/* Chat window */}
      <div
        ref={windowRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-header"
        className="fixed z-50
                   
                   /* Mobile: full screen */
                   inset-0
                   
                   /* Desktop: floating panel bottom-right */
                   md:inset-auto 
                   md:bottom-6 md:right-6 
                   md:w-[400px] md:h-[600px]
                   md:rounded-lg
                   
                   bg-white dark:bg-gray-900
                   shadow-2xl
                   flex flex-col
                   overflow-hidden"
      >
        {/* Header - Phase 4: Green instead of blue */}
        <div
          id="chat-header"
          className="flex items-center justify-between 
                     px-4 py-3 
                     text-white
                     border-b"
          style={{
            backgroundColor: "var(--chatbot-brand-green)",
            borderBottomColor: "var(--chatbot-green-dark)",
          }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--chatbot-green-tint)" }}
            />
            <h2 className="font-semibold text-sm md:text-base">AI Assistant</h2>
          </div>

          <div className="flex items-center gap-1">
            {/* F1: New chat button (only show if messages exist) */}
            {messages.length > 0 && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Start a new conversation? Your current chat will be saved.",
                    )
                  ) {
                    startNewConversation();
                  }
                }}
                className="p-2 rounded transition-colors
                           focus:outline-none focus:ring-2 focus:ring-white/50"
                style={{
                  color: "white",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor =
                    "var(--chatbot-green-dark)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
                aria-label="New conversation"
                title="Start new conversation"
                type="button"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={close}
              className="p-2 rounded transition-colors
                         focus:outline-none focus:ring-2 focus:ring-white/50"
              style={{
                color: "white",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor =
                  "var(--chatbot-green-dark)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
              aria-label="Minimize chat"
              type="button"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              onClick={close}
              className="p-2 rounded transition-colors md:hidden
                         focus:outline-none focus:ring-2 focus:ring-white/50"
              style={{
                color: "white",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor =
                  "var(--chatbot-green-dark)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
              aria-label="Close chat"
              type="button"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-hidden">
          <MessageList />
        </div>

        {/* Input area */}
        <div className="border-t border-gray-200 dark:border-gray-700">
          <Composer />
        </div>
      </div>
    </>
  );
}
