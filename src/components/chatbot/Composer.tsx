/**
 * Composer
 *
 * Message input field with send button.
 * Disabled during clarification/confirmation flows.
 */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { useChatbot } from "./ChatbotProvider";
import { Send, Loader2 } from "lucide-react";
import "@/styles/chatbot-tokens.css";

export function Composer() {
  const { status, sendMessage, loadDraft, setDraft } = useChatbot();
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load draft on mount
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setMessage(draft);
    }
  }, [loadDraft]);

  // Save draft on change
  useEffect(() => {
    setDraft(message);
  }, [message, setDraft]);

  // Auto-focus on mount
  useEffect(() => {
    if (textareaRef.current && status === "idle") {
      textareaRef.current.focus();
    }
  }, [status]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!message.trim() || isDisabled) {
      return;
    }

    const messageToSend = message.trim();
    setMessage("");

    await sendMessage(messageToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Enter to send, Shift+Enter for newline
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Phase 5: Fix placeholder - never show "Answer the question above..." when just clarifying
  // Only disable input during actual network requests
  const isDisabled =
    status === "sending" || status === "confirming" || status === "executing";

  // Dynamic placeholder - simpler and clearer
  const placeholderText =
    status === "sending"
      ? "Sending..."
      : status === "confirming"
        ? "Confirming..."
        : status === "executing"
          ? "Processing..."
          : "Type your message...";

  const isLoading = status === "sending" || status === "confirming";

  return (
    <form onSubmit={handleSubmit} className="p-4">
      <div className="flex gap-2 items-end">
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          placeholder={placeholderText}
          rows={1}
          className="flex-1 px-4 py-2 
                     bg-gray-100 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-700
                     rounded-lg
                     text-sm
                     resize-none
                     max-h-32
                     disabled:opacity-50 disabled:cursor-not-allowed
                     placeholder:text-gray-400 dark:placeholder:text-gray-500"
          style={{
            outline: "none",
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = "var(--chatbot-brand-green)";
            e.currentTarget.style.boxShadow =
              "0 0 0 2px var(--chatbot-green-tint)";
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = "";
            e.currentTarget.style.boxShadow = "";
          }}
          aria-label="Message input"
        />
        {/* Phase 4: Green send button */}
        <button
          type="submit"
          disabled={!message.trim() || isDisabled}
          className="p-3 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
          style={{
            backgroundColor:
              !message.trim() || isDisabled
                ? "var(--chatbot-muted)"
                : "var(--chatbot-brand-green)",
            cursor: !message.trim() || isDisabled ? "not-allowed" : "pointer",
            opacity: !message.trim() || isDisabled ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (message.trim() && !isDisabled) {
              e.currentTarget.style.backgroundColor =
                "var(--chatbot-green-dark)";
            }
          }}
          onMouseLeave={(e) => {
            if (message.trim() && !isDisabled) {
              e.currentTarget.style.backgroundColor =
                "var(--chatbot-brand-green)";
            }
          }}
          onFocus={(e) => {
            e.currentTarget.style.outlineColor = "var(--chatbot-brand-green)";
          }}
          aria-label="Send message"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </div>
      <p
        className="mt-2"
        style={{
          fontSize: "var(--chatbot-text-12)",
          color: "var(--chatbot-muted)",
        }}
      >
        Press Enter to send, Shift+Enter for new line
      </p>
    </form>
  );
}
