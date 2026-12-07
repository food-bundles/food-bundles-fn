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

export function Composer() {
  const {
    status,
    sendMessage,
    loadDraft,
    setDraft,
    currentClarification,
    currentProposal,
  } = useChatbot();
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

  // Phase 1: Fixed input disabling - remove dead "answering" status
  // Disable ONLY during active network requests
  const isDisabled =
    status === "sending" || status === "confirming" || status === "executing";

  // Phase 1: Dynamic placeholder text for better UX
  const placeholderText =
    status === "sending"
      ? "Sending your message..."
      : status === "confirming"
        ? "Confirming action..."
        : status === "executing"
          ? "Executing..."
          : status === "clarifying"
            ? "Answer the question above..."
            : status === "awaitingConfirm"
              ? "Type a new message or confirm/cancel above..."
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
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     disabled:opacity-50 disabled:cursor-not-allowed
                     placeholder:text-gray-400 dark:placeholder:text-gray-500"
          aria-label="Message input"
        />
        <button
          type="submit"
          disabled={!message.trim() || isDisabled}
          className="p-3 
                     bg-blue-600 hover:bg-blue-700 
                     text-white 
                     rounded-lg 
                     transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          aria-label="Send message"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
        Press Enter to send, Shift+Enter for new line
      </p>
    </form>
  );
}
