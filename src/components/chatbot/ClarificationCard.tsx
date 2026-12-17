/**
 * ClarificationCard
 *
 * UI for answering clarification questions.
 * Supports multiple choice (options) and free-text input.
 */

"use client";

import React, { useState } from "react";
import { useChatbot } from "./ChatbotProvider";
import { HelpCircle, Loader2 } from "lucide-react";

interface ClarificationCardProps {
  clarification: {
    conversationId: string;
    question: string;
    fieldName?: string;
    options?: string[];
  };
}

export function ClarificationCard({ clarification }: ClarificationCardProps) {
  const { sendMessage, cancelClarification, status } = useChatbot();
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [freeText, setFreeText] = useState("");

  const hasOptions = clarification.options && clarification.options.length > 0;
  const isProcessing = status === "answering";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const answer = hasOptions ? selectedOption : freeText.trim();
    if (!answer) return;

    await sendMessage(answer);
    setSelectedOption("");
    setFreeText("");
  };

  const handleCancel = () => {
    cancelClarification();
  };

  return (
    <div className="p-4 bg-[#FFF4DB] dark:bg-[#0A4F38]/20 border border-[#FFF4DB] dark:border-[#0A4F38] rounded-[16px]">
      <div className="flex items-start gap-2 mb-3">
        <HelpCircle className="w-5 h-5 text-[#0F6B4C] dark:text-[#E6F2EC] flex-shrink-0 mt-0.5" />
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {clarification.question}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Multiple choice options */}
        {hasOptions && (
          <div className="space-y-2">
            {clarification.options!.map((option) => (
              <label
                key={option}
                className="flex items-center gap-2 p-2 rounded border border-gray-200 dark:border-gray-700 hover:bg-white dark:hover:bg-gray-800 cursor-pointer"
              >
                <input
                  type="radio"
                  name="clarification-option"
                  value={option}
                  checked={selectedOption === option}
                  onChange={(e) => setSelectedOption(e.target.value)}
                  disabled={isProcessing}
                  className="text-[#0F6B4C] focus:ring-[#0F6B4C]"
                />
                <span className="text-sm text-gray-900 dark:text-gray-100">
                  {option}
                </span>
              </label>
            ))}
          </div>
        )}

        {/* Free text input */}
        {!hasOptions && (
          <input
            type="text"
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            disabled={isProcessing}
            placeholder="Type your answer..."
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm
                       bg-white dark:bg-gray-800 
                       focus:outline-none focus:ring-2 focus:ring-[#0F6B4C]
                       disabled:opacity-50"
            autoFocus
          />
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isProcessing}
            className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isProcessing || (!hasOptions ? !freeText.trim() : !selectedOption)
            }
            className="px-4 py-2 text-sm bg-[#0F6B4C] hover:bg-[#0A4F38] text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Answer"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
