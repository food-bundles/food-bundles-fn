"use client";

import { ChatbotProvider } from "./chatbot/ChatbotProvider";
import { ChatLauncher } from "./chatbot/ChatLauncher";
import { ChatWindow } from "./chatbot/ChatWindow";
import { useEffect } from "react";
import { useAuth } from "@/app/contexts/auth-context";

declare global {
  interface Window {
    chatbase: any;
  }
}

/**
 * Chatbot Component
 *
 * Native AI agent chatbot with Chatbase fallback.
 *
 * Native: When NEXT_PUBLIC_AI_CHATBOT_NATIVE=true (default)
 * Fallback: When native disabled or backend returns 'disabled' status
 */
export default function Chatbot() {
  const { user } = useAuth();
  const isNativeEnabled = process.env.NEXT_PUBLIC_AI_CHATBOT_NATIVE !== "false";

  // Chatbase fallback (isolated for future removal)
  useEffect(() => {
    if (isNativeEnabled) {
      // Native chat enabled, don't load Chatbase
      return;
    }

    // Load Chatbase as fallback
    const chatbaseId = process.env.NEXT_PUBLIC_CHATBASE_ID;
    if (!chatbaseId) {
      console.warn(
        "[Chatbot] Native chat disabled and no Chatbase ID configured",
      );
      return;
    }

    // Initialize Chatbase script
    if (!window.chatbase || window.chatbase("getState") !== "initialized") {
      window.chatbase = (...args: any[]) => {
        if (!window.chatbase.q) {
          window.chatbase.q = [];
        }
        window.chatbase.q.push(args);
      };

      window.chatbase = new Proxy(window.chatbase, {
        get(target, prop) {
          if (prop === "q") {
            return target.q;
          }
          return (...args: any[]) => target(prop, ...args);
        },
      });
    }

    const loadScript = () => {
      const script = document.createElement("script");
      script.src = "https://www.chatbase.co/embed.min.js";
      script.id = chatbaseId;
      script.setAttribute("domain", "www.chatbase.co");
      script.setAttribute("data-chatbot-id", chatbaseId);
      document.body.appendChild(script);

      // Identify user if logged in
      if (user) {
        setTimeout(() => identifyUser(), 1000);
      }
    };

    if (document.readyState === "complete") {
      loadScript();
    } else {
      window.addEventListener("load", loadScript);
    }

    const identifyUser = async () => {
      if (user && window.chatbase) {
        try {
          const response = await fetch("/api/chatbot/token", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId: user.id }),
          });

          if (response.ok) {
            const { token } = await response.json();
            window.chatbase("identify", { token });
          }
        } catch (error) {
          console.error("Failed to identify user with chatbot:", error);
        }
      }
    };
  }, [user, isNativeEnabled]);

  // Render native chatbot if enabled
  if (isNativeEnabled) {
    return (
      <ChatbotProvider>
        <ChatLauncher />
        <ChatWindow />
      </ChatbotProvider>
    );
  }

  // Render Chatbase fallback styles
  return (
    <style jsx global>{`
      #chatbase-bubble-button {
        display: none !important;
      }

      #chatbase-bubble .chatbase-close-button {
        display: block !important;
      }
    `}</style>
  );
}
