/**
 * ConfirmActionCard Component Tests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { ConfirmActionCard } from "./ConfirmActionCard";
import { ChatbotProvider } from "./ChatbotProvider";

// Mock the chatbot context
vi.mock("./ChatbotProvider", async () => {
  const actual = await vi.importActual("./ChatbotProvider");
  return {
    ...actual,
    useChatbot: () => ({
      confirmProposal: vi.fn().mockResolvedValue({ success: true }),
      cancelProposal: vi.fn(),
      status: "awaitingConfirm",
    }),
  };
});

describe("ConfirmActionCard", () => {
  const mockProposal = {
    proposalId: "prop-123",
    toolId: "cart.add_item" as const,
    summary: "Add 3 KG of Chili (Dried) for RWF 9,000",
    params: {
      productId: "prod-1",
      quantity: 3,
      unit: "KG",
    },
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes from now
  };

  it("should render proposal summary and parameters", () => {
    render(<ConfirmActionCard proposal={mockProposal} />);
    
    expect(screen.getByText("Confirm Action")).toBeInTheDocument();
    expect(screen.getByText("Add 3 KG of Chili (Dried) for RWF 9,000")).toBeInTheDocument();
    expect(screen.getByText("Parameters:")).toBeInTheDocument();
    expect(screen.getByText("productId:")).toBeInTheDocument();
    expect(screen.getByText("prod-1")).toBeInTheDocument();
  });

  it("should show Confirm and Cancel buttons", () => {
    render(<ConfirmActionCard proposal={mockProposal} />);
    
    expect(screen.getByRole("button", { name: /Confirm/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
  });

  it("should show expiry countdown timer", () => {
    render(<ConfirmActionCard proposal={mockProposal} />);
    
    // Should show time remaining (e.g., "in 10 minutes")
    expect(screen.getByText(/in \d+ minutes?/)).toBeInTheDocument();
  });

  it("should show expired state when past expiry", () => {
    const expiredProposal = {
      ...mockProposal,
      expiresAt: new Date(Date.now() - 1000), // 1 second ago
    };
    
    render(<ConfirmActionCard proposal={expiredProposal} />);
    
    expect(screen.getByText(/This action has expired/i)).toBeInTheDocument();
    const confirmButton = screen.getByRole("button", { name: /Confirm/i });
    expect(confirmButton).toBeDisabled();
  });

  it("should disable buttons during processing", async () => {
    const { useChatbot } = await import("./ChatbotProvider");
    vi.mocked(useChatbot).mockReturnValue({
      confirmProposal: vi.fn().mockResolvedValue({ success: true }),
      cancelProposal: vi.fn(),
      status: "confirming",
    } as any);

    render(<ConfirmActionCard proposal={mockProposal} />);
    
    const confirmButton = screen.getByRole("button", { name: /Confirming/i });
    expect(confirmButton).toBeDisabled();
  });
});
