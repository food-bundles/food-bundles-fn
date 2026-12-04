/**
 * ChatLauncher
 * 
 * Floating action button to open chatbot.
 * Bottom-right on desktop, bottom-center on mobile.
 */

'use client';

import React from 'react';
import { useChatbot } from './ChatbotProvider';
import { MessageCircle } from 'lucide-react';

export function ChatLauncher() {
  const { isOpen, isEnabled, open } = useChatbot();

  // Don't render if disabled or already open
  if (!isEnabled || isOpen) {
    return null;
  }

  return (
    <button
      onClick={() => open()}
      className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-50 
                 w-14 h-14 md:w-16 md:h-16 
                 bg-blue-600 hover:bg-blue-700 
                 text-white rounded-full 
                 shadow-lg hover:shadow-xl 
                 transition-all duration-200 
                 flex items-center justify-center
                 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      aria-label="Open AI assistant"
      type="button"
    >
      <MessageCircle className="w-6 h-6 md:w-7 md:h-7" />
    </button>
  );
}
