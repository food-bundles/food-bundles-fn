/**
 * MessageBubble
 *
 * Single message in the chat (user, assistant, or system).
 * Updated with FoodBundles design system.
 */

"use client";

import React from "react";
import { ChatMessage } from "@/lib/ai/types";
import { User, Bot, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { RichDataRenderer } from "./rich-cards/RichDataRenderer";
import { LoginPrompt } from "./LoginPrompt";
import { ErrorBanner } from "./ErrorBanner";
import { QuickReplyChips } from "./QuickReplyChips";
import { useChatbot } from "./ChatbotProvider";
import {
  migrateLegacyContent,
  assertNoInternalData,
} from "@/lib/ai/validation";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const { role, content, timestamp, data, loginRequired, error, suggestions } =
    message;
  const { sendMessage, sendEvent, reset } = useChatbot();

  // Phase 1: Migrate legacy content that embeds JSON blocks
  // This handles old messages in history without breaking them
  const legacyData = !data ? migrateLegacyContent(content) : null;
  const displayContent = legacyData ? legacyData.text : content;
  const displayData = data || legacyData?.data;

  // Determine response type for quick reply defaults
  const responseType = displayData?.type || "message";

  // Runtime assertion: check for UUID leaks
  if (process.env.NODE_ENV === "development") {
    assertNoInternalData(displayContent);
  }

  // System messages (login required, handoff, errors)
  if (role === "system") {
    // Phase 3: Render login prompt if present
    if (loginRequired) {
      return (
        <LoginPrompt
          message={loginRequired.message || content}
          resumeToken={loginRequired.resumeToken}
        />
      );
    }

    // Phase 3: Render error banner if present
    if (error) {
      return (
        <ErrorBanner
          error={error}
          onRetry={
            error.retryable
              ? () => {
                  // Find last user message and retry
                  // Note: We can't directly access messages array here, so use a simplified approach
                  // The parent MessageList would need to pass this, or we accept it as a limitation
                  // For now, error messages won't have retry in-line
                }
              : undefined
          }
          onDismiss={() => reset()}
        />
      );
    }

    // Generic system message (handoff, etc)
    return (
      <div className="flex justify-center">
        <div className="max-w-md px-5 py-3 rounded-[16px] bg-[#FFF4DB] border border-[#FFF4DB]">
          <div className="flex items-start gap-2">
            <AlertCircle
              className="w-5 h-5 text-[#0E1A14] flex-shrink-0 mt-0.5"
              strokeWidth={2}
            />
            <p className="text-[15px] leading-[20px] text-[#0E1A14]">
              {content}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // User message
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="flex items-start gap-2 max-w-[80%]">
          <div className="bg-[#0F6B4C] text-white px-5 py-3 rounded-[20px] rounded-tr-sm">
            <p className="text-[15px] leading-[20px] whitespace-pre-wrap break-words">
              {content}
            </p>
            <time
              className="text-[12px] opacity-75 mt-1.5 block"
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              {format(timestamp, "HH:mm")}
            </time>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#E6F2EC] dark:bg-[#0A4F38] flex items-center justify-center flex-shrink-0">
            <User
              className="w-5 h-5 text-[#0F6B4C] dark:text-[#E6F2EC]"
              strokeWidth={2}
            />
          </div>
        </div>
      </div>
    );
  }

  // Assistant message - Phase 1: Use data from separate field
  return (
    <div className="flex justify-start">
      <div className="flex items-start gap-2 max-w-[80%]">
        <div className="w-10 h-10 rounded-full bg-[#F4F6F5] dark:bg-[#5B6B63] flex items-center justify-center flex-shrink-0">
          <Bot
            className="w-5 h-5 text-[#5B6B63] dark:text-white"
            strokeWidth={2}
          />
        </div>
        <div className="space-y-3 w-full">
          {/* Text content - F3: Markdown rendering */}
          {displayContent && (
            <div className="bg-[#F4F6F5] dark:bg-[#5B6B63] text-[#0E1A14] dark:text-white px-5 py-3 rounded-[20px] rounded-tl-sm max-w-full">
              <MarkdownRenderer content={displayContent} />
              <time
                className="text-[12px] opacity-60 mt-1.5 block"
                style={{ fontFeatureSettings: '"tnum"' }}
              >
                {format(timestamp, "HH:mm")}
              </time>
            </div>
          )}

          {/* Structured data rendering - Phase 5: Remove min-width, let it be responsive */}
          {displayData && (
            <div className="w-full overflow-hidden">
              <RichDataRenderer
                data={displayData}
                onAddToCart={(productId, quantity) => {
                  sendEvent("add_to_cart", { productId, quantity });
                }}
              />
            </div>
          )}

          {/* Timestamp for data-only messages */}
          {displayData && !displayContent && (
            <time
              className="text-[12px] opacity-60 ml-1 block text-[#5B6B63]"
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              {format(timestamp, "HH:mm")}
            </time>
          )}

          {/* Phase 5: Quick reply chips */}
          <QuickReplyChips
            suggestions={suggestions}
            responseType={responseType as any}
            onSelect={(text) => sendMessage(text)}
          />
        </div>
      </div>
    </div>
  );
}
