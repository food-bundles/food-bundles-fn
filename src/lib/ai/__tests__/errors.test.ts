import { describe, it, expect } from "vitest";
import {
  ERROR_CODES,
  isAbortError,
  mapHttpError,
  showsErrorBanner,
  toAgentApiError,
} from "../errors";
import { AgentApiError } from "../types";

describe("isAbortError", () => {
  it("recognises the cancelled error the client throws", () => {
    const cancelled = new AgentApiError(ERROR_CODES.ABORTED, "Request cancelled.");
    expect(isAbortError(cancelled)).toBe(true);
  });

  it("recognises a browser AbortError", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(isAbortError(abort)).toBe(true);
  });

  it("is false for other errors", () => {
    expect(isAbortError(new AgentApiError(ERROR_CODES.SERVER_ERROR, "x"))).toBe(false);
    expect(isAbortError(new Error("boom"))).toBe(false);
    expect(isAbortError("boom")).toBe(false);
  });
});

describe("toAgentApiError", () => {
  it("keeps an AgentApiError as it is", () => {
    const error = new AgentApiError(ERROR_CODES.RATE_LIMIT, "Slow down", 429, true);
    expect(toAgentApiError(error)).toBe(error);
  });

  it("does not show a raw technical message", () => {
    const error = toAgentApiError(new TypeError("Cannot read properties of undefined"));
    expect(error.message).not.toContain("undefined");
    expect(showsErrorBanner(error.code)).toBe(true);
  });

  it("handles values that are not errors", () => {
    const error = toAgentApiError({ weird: true });
    expect(error.code).toBe(ERROR_CODES.UNKNOWN);
    expect(error.retryable).toBe(true);
  });
});

describe("mapHttpError", () => {
  it("uses the server's message for a 400", () => {
    const error = mapHttpError(400, { error: { message: "Quantity is too large" } });
    expect(error.message).toBe("Quantity is too large");
    expect(showsErrorBanner(error.code)).toBe(false);
  });

  it("treats 5xx as a retryable banner error", () => {
    const error = mapHttpError(503);
    expect(error.retryable).toBe(true);
    expect(showsErrorBanner(error.code)).toBe(true);
  });
});
