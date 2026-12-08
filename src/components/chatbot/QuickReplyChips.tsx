/**
 * QuickReplyChips
 *
 * Contextual quick-reply suggestions shown after assistant messages.
 * Uses backend suggestions[] array when available, otherwise generates
 * sensible defaults based on response type.
 */

"use client";

import React from "react";
import "@/styles/chatbot-tokens.css";

interface QuickReplyChipsProps {
  suggestions?: string[];
  responseType?: "products" | "cart" | "orders" | "proposal" | "message";
  onSelect: (text: string) => void;
}

/**
 * Default suggestions based on response type
 */
const DEFAULT_SUGGESTIONS: Record<string, string[]> = {
  products: ["Show in-stock only", "View my cart", "Filter by price"],
  cart: ["Proceed to checkout", "Browse more products", "Clear cart"],
  orders: ["Track my order", "Browse products", "View my cart"],
  proposal: ["Yes, confirm", "No, cancel", "Tell me more"],
  message: ["Browse products", "View my cart", "My orders", "Help"],
};

export function QuickReplyChips({
  suggestions,
  responseType = "message",
  onSelect,
}: QuickReplyChipsProps) {
  // Use backend suggestions if provided, otherwise use defaults
  const chips =
    suggestions && suggestions.length > 0
      ? suggestions
      : suggestions?.length === 0
        ? []
        : DEFAULT_SUGGESTIONS[responseType] || DEFAULT_SUGGESTIONS.message;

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
