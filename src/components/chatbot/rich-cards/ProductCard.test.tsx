/**
 * ProductCard Component Tests
 */

import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProductCard } from "./ProductCard";

describe("ProductCard", () => {
  const mockProduct = {
    id: "prod-1",
    productName: "Chili (Dried)",
    currency: "RWF",
    unit: "KG",
    unitPrice: 3000,
    inStock: true,
    productImage: "https://example.com/chili.jpg",
  };

  it("should render product with image", () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText("Chili (Dried)")).toBeInTheDocument();
    expect(screen.getByText(/RWF 3,000/)).toBeInTheDocument();
    expect(screen.getByText("/ KG")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Add/i })).toBeInTheDocument();
  });

  it("should show fallback icon when image is missing", () => {
    const productNoImage = { ...mockProduct, productImage: undefined };
    const { container } = render(<ProductCard product={productNoImage} />);

    // Check for fallback icon (Package icon)
    const fallbackIcon = container.querySelector(".fallback-icon");
    expect(fallbackIcon).toBeInTheDocument();
  });

  it("should show out of stock state", () => {
    const outOfStockProduct = { ...mockProduct, inStock: false };
    render(<ProductCard product={outOfStockProduct} />);

    expect(screen.getByText("Out of Stock")).toBeInTheDocument();
    // No stepper or Add button for an out-of-stock product
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("should show discount badge and original price", () => {
    const discountedProduct = {
      ...mockProduct,
      discountPercentage: 20,
    };
    render(<ProductCard product={discountedProduct} />);

    expect(screen.getByText("-20%")).toBeInTheDocument();
    // Final price: 3000 * 0.8 = 2400
    expect(screen.getByText(/RWF 2,400/)).toBeInTheDocument();
    // Original price struck through
    expect(screen.getByText(/RWF 3,000/)).toBeInTheDocument();
  });

  it("should call onAddToCart when Add button clicked", async () => {
    const mockOnAddToCart = vi.fn();
    render(<ProductCard product={mockProduct} onAddToCart={mockOnAddToCart} />);

    const addButton = screen.getByRole("button", { name: /Add/i });
    addButton.click();

    // KG products start at the minimum quantity of 1
    expect(mockOnAddToCart).toHaveBeenCalledWith("prod-1", 1);
  });

  it("should send the quantity chosen with the stepper", async () => {
    const mockOnAddToCart = vi.fn();
    render(<ProductCard product={mockProduct} onAddToCart={mockOnAddToCart} />);

    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: /^Add$/i }));

    // KG steps by 0.5
    expect(mockOnAddToCart).toHaveBeenCalledWith("prod-1", 1.5);
  });

  it("should not call onAddToCart when product is out of stock", async () => {
    const mockOnAddToCart = vi.fn();
    const outOfStockProduct = { ...mockProduct, inStock: false };
    render(
      <ProductCard product={outOfStockProduct} onAddToCart={mockOnAddToCart} />,
    );

    expect(screen.queryByRole("button", { name: /Add/i })).not.toBeInTheDocument();
    expect(mockOnAddToCart).not.toHaveBeenCalled();
  });
});
