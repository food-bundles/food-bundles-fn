/**
 * AI Agent Storage Utilities
 *
 * SessionStorage: ephemeral, cleared on tab close
 * LocalStorage: persistent across sessions
 */

const STORAGE_KEYS = {
  // SessionStorage (ephemeral)
  CONVERSATION_ID: "ai-conversation-id",
  RESUME_TOKEN: "ai-resume-token",
  DRAFT_MESSAGE: "ai-draft-message",
  ANON_TOKEN: "ai-anon-token", // F1: Guest anonymous token

  // LocalStorage (persistent)
  CHAT_OPEN_PREF: "ai-chat-open-pref",
  RECENT_CONVERSATIONS: "ai-recent-conversations",
  NATIVE_CHAT_ENABLED: "ai-native-chat-enabled",
} as const;

// ============================================================================
// SessionStorage (Ephemeral)
// ============================================================================

export function saveConversationId(conversationId: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.CONVERSATION_ID, conversationId);
  } catch (error) {
    console.warn("[AI Storage] Failed to save conversation ID:", error);
  }
}

export function getConversationId(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.CONVERSATION_ID);
  } catch (error) {
    console.warn("[AI Storage] Failed to get conversation ID:", error);
    return null;
  }
}

export function clearConversationId(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.CONVERSATION_ID);
  } catch (error) {
    console.warn("[AI Storage] Failed to clear conversation ID:", error);
  }
}

export function saveResumeToken(resumeToken: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.RESUME_TOKEN, resumeToken);
  } catch (error) {
    console.warn("[AI Storage] Failed to save resume token:", error);
  }
}

export function getResumeToken(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.RESUME_TOKEN);
  } catch (error) {
    console.warn("[AI Storage] Failed to get resume token:", error);
    return null;
  }
}

export function clearResumeToken(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.RESUME_TOKEN);
  } catch (error) {
    console.warn("[AI Storage] Failed to clear resume token:", error);
  }
}

export function saveDraftMessage(message: string): void {
  try {
    if (message.trim()) {
      sessionStorage.setItem(STORAGE_KEYS.DRAFT_MESSAGE, message);
    } else {
      clearDraftMessage();
    }
  } catch (error) {
    console.warn("[AI Storage] Failed to save draft message:", error);
  }
}

export function getDraftMessage(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.DRAFT_MESSAGE);
  } catch (error) {
    console.warn("[AI Storage] Failed to get draft message:", error);
    return null;
  }
}

export function clearDraftMessage(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.DRAFT_MESSAGE);
  } catch (error) {
    console.warn("[AI Storage] Failed to clear draft message:", error);
  }
}

// F1: Anonymous token for guests
export function saveAnonToken(anonToken: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ANON_TOKEN, anonToken);
  } catch (error) {
    console.warn("[AI Storage] Failed to save anon token:", error);
  }
}

export function getAnonToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.ANON_TOKEN);
  } catch (error) {
    console.warn("[AI Storage] Failed to get anon token:", error);
    return null;
  }
}

export function clearAnonToken(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.ANON_TOKEN);
  } catch (error) {
    console.warn("[AI Storage] Failed to clear anon token:", error);
  }
}

// ============================================================================
// LocalStorage (Persistent)
// ============================================================================

export function saveChatOpenPreference(isOpen: boolean): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CHAT_OPEN_PREF,
      isOpen ? "true" : "false",
    );
  } catch (error) {
    console.warn("[AI Storage] Failed to save chat open preference:", error);
  }
}

export function getChatOpenPreference(): boolean | null {
  try {
    const value = localStorage.getItem(STORAGE_KEYS.CHAT_OPEN_PREF);
    if (value === null) return null;
    return value === "true";
  } catch (error) {
    console.warn("[AI Storage] Failed to get chat open preference:", error);
    return null;
  }
}

export function saveRecentConversation(conversationId: string): void {
  try {
    const recent = getRecentConversations();

    // Add to front, remove duplicates, keep max 10
    const updated = [
      conversationId,
      ...recent.filter((id) => id !== conversationId),
    ].slice(0, 10);

    localStorage.setItem(
      STORAGE_KEYS.RECENT_CONVERSATIONS,
      JSON.stringify(updated),
    );
  } catch (error) {
    console.warn("[AI Storage] Failed to save recent conversation:", error);
  }
}

export function getRecentConversations(): string[] {
  try {
    const value = localStorage.getItem(STORAGE_KEYS.RECENT_CONVERSATIONS);
    if (!value) return [];

    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("[AI Storage] Failed to get recent conversations:", error);
    return [];
  }
}

export function isNativeChatEnabled(): boolean {
  try {
    // Check if we're in a browser environment
    if (typeof window === "undefined") {
      return true; // Default to enabled on server
    }

    // Check localStorage override first
    const override = localStorage.getItem(STORAGE_KEYS.NATIVE_CHAT_ENABLED);
    if (override !== null) {
      return override === "true";
    }

    // Native chat always enabled (Chatbase removed)
    return true;
  } catch (error) {
    console.warn("[AI Storage] Failed to check native chat enabled:", error);
    return true; // Default to enabled
  }
}

export function setNativeChatEnabled(enabled: boolean): void {
  try {
    if (typeof window === "undefined") {
      return; // Can't set localStorage on server
    }

    localStorage.setItem(
      STORAGE_KEYS.NATIVE_CHAT_ENABLED,
      enabled ? "true" : "false",
    );
  } catch (error) {
    console.warn("[AI Storage] Failed to set native chat enabled:", error);
  }
}

// ============================================================================
// Clear All
// ============================================================================

export function clearAllAiStorage(): void {
  clearConversationId();
  clearResumeToken();
  clearDraftMessage();
  clearAnonToken();
}
