/**
 * QuickReplyChips Component Tests
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QuickReplyChips } from "./QuickReplyChips";

describe("QuickReplyChips", () => {
  it("should render backend suggestions when provided", () => {
    const mockOnSelect = vi.fn();
    const suggestions = ["Option 1", "Option 2", "Option 3"];

    render(
      <QuickReplyChips suggestions={suggestions} onSelect={mockOnSelect} />,
    );

    expect(screen.getByText("Option 1")).toBeInTheDocument();
    expect(screen.getByText("Option 2")).toBeInTheDocument();
    expect(screen.getByText("Option 3")).toBeInTheDocument();
  });

  it("should use default suggestions for products response type", () => {
    const mockOnSelect = vi.fn();

    render(<QuickReplyChips responseType="products" onSelect={mockOnSelect} />);

    expect(screen.getByText("Show in-stock only")).toBeInTheDocument();
    expect(screen.getByText("View my cart")).toBeInTheDocument();
  });

  it("should use default suggestions for cart response type", () => {
    const mockOnSelect = vi.fn();

    render(<QuickReplyChips responseType="cart" onSelect={mockOnSelect} />);

    expect(screen.getByText("Proceed to checkout")).toBeInTheDocument();
    expect(screen.getByText("Browse more products")).toBeInTheDocument();
  });

  it("should limit to 4 chips maximum", () => {
    const mockOnSelect = vi.fn();
    const suggestions = ["One", "Two", "Three", "Four", "Five", "Six"];

    const { container } = render(
      <QuickReplyChips suggestions={suggestions} onSelect={mockOnSelect} />,
    );

    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(4);
    expect(screen.queryByText("Five")).not.toBeInTheDocument();
  });

  it("should call onSelect when chip is clicked", async () => {
    const mockOnSelect = vi.fn();
    const suggestions = ["Test option"];
    render(
      <QuickReplyChips suggestions={suggestions} onSelect={mockOnSelect} />,
    );

    const button = screen.getByText("Test option");
    button.click();

    expect(mockOnSelect).toHaveBeenCalledWith("Test option");
  });

  it("should not render if no suggestions", () => {
    const mockOnSelect = vi.fn();
    const { container } = render(
      <QuickReplyChips suggestions={[]} onSelect={mockOnSelect} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("should have accessible role and label", () => {
    const mockOnSelect = vi.fn();
    const suggestions = ["Option 1"];

    render(
      <QuickReplyChips suggestions={suggestions} onSelect={mockOnSelect} />,
    );

    const group = screen.getByRole("group", {
      name: /Quick reply suggestions/i,
    });
    expect(group).toBeInTheDocument();
  });
});
