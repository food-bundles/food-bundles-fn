"use client";

import { ChatbotProvider } from "./chatbot/ChatbotProvider";
import { ChatLauncher } from "./chatbot/ChatLauncher";
import { ChatWindow } from "./chatbot/ChatWindow";

/**
 * Chatbot Component
 *
 * Native AI agent chatbot.
 * Replaces legacy Chatbase integration.
 */
export default function Chatbot() {
  return (
    <ChatbotProvider>
      <ChatLauncher />
      <ChatWindow />
    </ChatbotProvider>
  );
}
