/**
 * MessageBubble Tests: error display (banner vs reply) and the Add button label
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "@/lib/ai/types";

const chat = vi.hoisted(() => ({
  sendMessage: vi.fn(),
  sendEvent: vi.fn(),
  messages: [] as unknown[],
}));

vi.mock("./ChatbotProvider", () => ({
  useChatbot: () => chat,
}));

function systemError(code: string, retryable: boolean): ChatMessage {
  return {
    id: "m-err",
    role: "system",
    content: "Something about the request",
    timestamp: new Date(),
    error: { code, message: "Something about the request", retryable },
  } as ChatMessage;
}

describe("MessageBubble", () => {
  beforeEach(() => {
    chat.sendMessage.mockReset();
    chat.sendEvent.mockReset();
    chat.messages = [
      { id: "u1", role: "user", content: "show me chili", timestamp: new Date() },
    ];
  });

  it("shows a connection error as a banner that retries the last message", () => {
    render(<MessageBubble message={systemError("NETWORK_ERROR", true)} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(chat.sendMessage).toHaveBeenCalledWith("show me chili");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("dismisses a banner without clearing the chat", () => {
    render(<MessageBubble message={systemError("SERVER_ERROR", false)} />);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss error" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(chat.sendMessage).not.toHaveBeenCalled();
  });

  it.each(["PROPOSAL_EXPIRED", "INVALID_INPUT", "VALIDATION_ERROR"])(
    "shows %s as a normal reply with recovery chips, not a banner",
    (code) => {
      render(<MessageBubble message={systemError(code, false)} />);

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByText("Something about the request")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Browse products/ })).toBeInTheDocument();
    },
  );

  it("labels the Add event with the product and quantity", () => {
    const message = {
      id: "a1",
      role: "assistant",
      content: "Here are the products",
      timestamp: new Date(),
      data: {
        type: "products",
        products: [
          {
            id: "prod-1",
            productName: "Chili (Dried)",
            currency: "RWF",
            unit: "KG",
            unitPrice: 3000,
            inStock: true,
          },
        ],
      },
    } as ChatMessage;

    render(<MessageBubble message={message} />);
    fireEvent.click(screen.getByRole("button", { name: /^Add/i }));

    expect(chat.sendEvent).toHaveBeenCalledWith(
      "add_to_cart",
      { productId: "prod-1", quantity: 1 },
      "Add 1 KG of Chili (Dried)",
    );
  });
});
