/**
 * Readers for backend suggestions and form blocks
 */

import { describe, it, expect } from "vitest";
import { readFormBlock, readSuggestions } from "../validation";

describe("readSuggestions", () => {
  it("keeps short strings, trimmed, at most 6", () => {
    expect(readSuggestions([" Browse products ", "", 3, "View cart", "a".repeat(61)])).toEqual([
      "Browse products",
      "View cart",
    ]);
    expect(readSuggestions(["1", "2", "3", "4", "5", "6", "7"])).toHaveLength(6);
  });

  it("returns undefined for anything else", () => {
    expect(readSuggestions(undefined)).toBeUndefined();
    expect(readSuggestions("Browse")).toBeUndefined();
    expect(readSuggestions([])).toBeUndefined();
  });
});

describe("readFormBlock", () => {
  it("accepts a well-formed form block", () => {
    const form = { kind: "form", formId: "signup", title: "Create your account", prefill: { role: "RESTAURANT" } };
    expect(readFormBlock(form)).toEqual(form);
  });

  it("rejects malformed blocks", () => {
    expect(readFormBlock(undefined)).toBeUndefined();
    expect(readFormBlock({ kind: "card", formId: "signup", title: "x" })).toBeUndefined();
    expect(readFormBlock({ kind: "form", formId: "", title: "x" })).toBeUndefined();
    expect(readFormBlock({ kind: "form", formId: "signup" })).toBeUndefined();
  });
});
