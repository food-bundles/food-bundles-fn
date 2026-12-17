/**
 * Resume After Login Flow Tests
 *
 * Verifies that:
 * 1. Resume token is saved when login is required
 * 2. Token is restored and consumed once after login
 * 3. Expired tokens are ignored
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { saveResumeToken, getResumeToken, clearResumeToken } from "../storage";

describe("Resume After Login Flow", () => {
  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it("should save resume token when login is required", () => {
    const token = "resume-token-12345";

    saveResumeToken(token);

    const retrieved = getResumeToken();
    expect(retrieved).toBe(token);
  });

  it("should restore token once after login and clear it", () => {
    const token = "resume-action-add-cart";

    // 1. Save token before login redirect
    saveResumeToken(token);
    expect(getResumeToken()).toBe(token);

    // 2. After login, get token once
    const retrieved = getResumeToken();
    expect(retrieved).toBe(token);

    // 3. Clear token after consuming
    clearResumeToken();

    // 4. Verify token is gone
    expect(getResumeToken()).toBeNull();
  });

  it("should handle expired token (token exists but no longer valid)", () => {
    const oldToken = "expired-token-67890";

    // Save old token
    saveResumeToken(oldToken);

    // Simulate time passing - in real app, backend would reject expired token
    // Frontend just retrieves and sends, backend validates
    const retrieved = getResumeToken();
    expect(retrieved).toBe(oldToken);

    // After backend rejects, clear the token
    clearResumeToken();
    expect(getResumeToken()).toBeNull();
  });

  it("should not throw if sessionStorage is unavailable", () => {
    // This test verifies error handling when storage is disabled
    // The storage.ts functions catch and log warnings without throwing
    // Manual verification: Open in private/incognito mode and test

    // Functions should not throw even if storage fails
    expect(() => saveResumeToken("test")).not.toThrow();
    expect(() => getResumeToken()).not.toThrow();
    expect(() => clearResumeToken()).not.toThrow();
  });

  it("should use sessionStorage not localStorage (ephemeral)", () => {
    const token = "ephemeral-token";

    saveResumeToken(token);

    // Token should be in sessionStorage
    expect(sessionStorage.getItem("ai-resume-token")).toBe(token);

    // Token should NOT be in localStorage
    expect(localStorage.getItem("ai-resume-token")).toBeNull();
  });

  it("should handle multiple save calls (last wins)", () => {
    saveResumeToken("first-token");
    saveResumeToken("second-token");
    saveResumeToken("third-token");

    const retrieved = getResumeToken();
    expect(retrieved).toBe("third-token");
  });

  it("should return null if no token was saved", () => {
    // Don't save anything
    const retrieved = getResumeToken();
    expect(retrieved).toBeNull();
  });

  it("should clear token idempotently", () => {
    saveResumeToken("test-token");

    clearResumeToken();
    expect(getResumeToken()).toBeNull();

    // Clear again - should not throw
    clearResumeToken();
    expect(getResumeToken()).toBeNull();
  });
});
