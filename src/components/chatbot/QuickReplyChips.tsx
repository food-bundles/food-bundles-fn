/**
 * QuickReplyChips
 *
 * F7: Backend-driven suggestions only. No defaults.
 * Shows contextual quick-reply suggestions from backend suggestions[] array.
 */

"use client";

import React from "react";
import "@/styles/chatbot-tokens.css";

interface QuickReplyChipsProps {
  suggestions?: string[];
  responseType?: "products" | "cart" | "orders" | "proposal" | "message";
  onSelect: (text: string) => void;
}

export function QuickReplyChips({
  suggestions,
  responseType = "message",
  onSelect,
}: QuickReplyChipsProps) {
  // F7: Only show backend-provided suggestions, no defaults
  const chips = suggestions || [];

  // Limit to 4 chips max
  const displayChips = chips.slice(0, 4);

  if (displayChips.length === 0) {
    return null;
  }

  return (
    <div
      className="flex flex-wrap gap-2 mt-3"
      role="group"
      aria-label="Quick reply suggestions"
    >
      {displayChips.map((chip, index) => (
        <button
          key={`${chip}-${index}`}
          onClick={() => onSelect(chip)}
          className="px-4 py-2 rounded-[var(--chatbot-radius-12)] border transition-all"
          style={{
            fontSize: "var(--chatbot-text-13)",
            fontWeight: "var(--chatbot-weight-medium)",
            backgroundColor: "var(--chatbot-green-tint)",
            borderColor: "var(--chatbot-brand-green)",
            color: "var(--chatbot-green-dark)",
            minHeight: "var(--chatbot-tap-min)",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor =
              "var(--chatbot-brand-green)";
            e.currentTarget.style.color = "white";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "var(--chatbot-green-tint)";
            e.currentTarget.style.color = "var(--chatbot-green-dark)";
          }}
          type="button"
        >
          {chip}
        </button>
      ))}
    </div>
  );
}
