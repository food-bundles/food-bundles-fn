/**
 * ChatLauncher
 *
 * Floating action button to open chatbot.
 * Bottom-right on desktop, bottom-center on mobile.
 *
 * Role Gating: Shows for GUEST, RESTAURANT, HOTEL, AFFILIATOR only.
 */

"use client";

import React from "react";
import { useChatbot } from "./ChatbotProvider";
import { useAuth } from "@/app/contexts/auth-context";
import { MessageCircle } from "lucide-react";

// Allowed roles per backend TOOL_REGISTRY
const ALLOWED_ROLES = ["RESTAURANT", "HOTEL", "AFFILIATOR"];

export function ChatLauncher() {
  const { isOpen, isEnabled, open } = useChatbot();
  const { user, isAuthenticated } = useAuth();

  // Don't render if disabled or already open
  if (!isEnabled || isOpen) {
    return null;
  }

  // Role gating: show for guests and allowed roles only
  if (isAuthenticated && user && !ALLOWED_ROLES.includes(user.role)) {
    return null; // Hide for FARMER, TRADER, ADMIN, etc.
  }

  return (
    <button
      onClick={() => open()}
      className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-50 
                 w-14 h-14 md:w-16 md:h-16 
                 bg-[#0F6B4C] hover:bg-[#0A4F38] 
                 text-white rounded-full 
                 shadow-lg hover:shadow-xl 
                 transition-all duration-200 
                 flex items-center justify-center
                 focus:outline-none focus:ring-2 focus:ring-[#0F6B4C] focus:ring-offset-2"
      aria-label="Open AI assistant"
      type="button"
    >
      <MessageCircle className="w-6 h-6 md:w-7 md:h-7" />
    </button>
  );
}
