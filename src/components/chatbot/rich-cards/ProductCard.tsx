/**
 * ProductCard - AI Chat Version
 *
 * F4: Single-column list card with 72px image left, quantity stepper,
 * working Add button that sends event add_to_cart {productId, qty}.
 * Per AI-V2-PLAN.md section 9.
 */

"use client";

import React from "react";
import Image from "next/image";
import { ShoppingCart, Package, Plus, Minus } from "lucide-react";
import "@/styles/chatbot-tokens.css";

interface ProductCardProps {
  product: {
    id: string;
    productName: string;
    currency: string;
    unit: string;
    inStock: boolean;
    productImage?: string;
    unitPrice?: number;
    discountPercentage?: number;
    minQty?: number; // Minimum quantity allowed
  };
  onAddToCart?: (productId: string, quantity: number) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [isLoading, setIsLoading] = React.useState(false);

  const {
    id,
    productName,
    currency,
    unit,
    inStock,
    productImage,
    unitPrice,
    discountPercentage,
    minQty = 1,
  } = product;

  const finalPrice =
    unitPrice && discountPercentage
      ? unitPrice * (1 - discountPercentage / 100)
      : unitPrice;

  // Determine step based on unit (0.5 for kg, otherwise 1)
  const step = unit.toLowerCase() === "kg" ? 0.5 : 1;
  const [quantity, setQuantity] = React.useState(Math.max(minQty, step));

  const handleIncrement = () => {
    setQuantity((prev) => prev + step);
  };

  const handleDecrement = () => {
    setQuantity((prev) => Math.max(minQty, prev - step));
  };

  const handleAddToCart = async () => {
    if (!onAddToCart || !inStock) return;

    setIsLoading(true);
    try {
      await onAddToCart(id, quantity);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[var(--chatbot-ink)] rounded-[var(--chatbot-radius-20)] border border-gray-200 dark:border-[var(--chatbot-muted)] p-3 hover:shadow-md transition-shadow">
      {/* F4: Single-column layout - image 72px left */}
      <div className="flex gap-3">
        {/* Product Image - 72px square */}
        <div
          className="relative flex-shrink-0 bg-[var(--chatbot-background)] dark:bg-[var(--chatbot-green-dark)] rounded-[var(--chatbot-radius-12)] overflow-hidden"
          style={{ width: "72px", height: "72px" }}
        >
          {productImage ? (
            <Image
              src={productImage}
              alt={productName}
              fill
              className="object-contain p-1"
              sizes="72px"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fallback = e.currentTarget.parentElement?.querySelector(
                  ".fallback-icon",
                ) as HTMLElement;
                if (fallback) fallback.style.display = "flex";
              }}
            />
          ) : null}
          {/* Fallback icon */}
          <div
            className={`h-full flex items-center justify-center fallback-icon ${productImage ? "hidden" : ""}`}
          >
            <Package
              className="w-8 h-8 text-[var(--chatbot-muted)]"
              strokeWidth={2}
            />
          </div>

          {/* Discount Badge */}
          {discountPercentage && discountPercentage > 0 && (
            <div
              className="absolute top-1 right-1 px-1.5 py-0.5 rounded-[var(--chatbot-radius-8)] font-semibold text-[10px] leading-tight"
              style={{
                backgroundColor: "var(--chatbot-green-tint)",
                color: "var(--chatbot-green-dark)",
              }}
            >
              -{discountPercentage}%
            </div>
          )}
        </div>

        {/* Product Info - Flex grow */}
        <div className="flex-1 min-w-0">
          {/* Name - up to 2 lines */}
          <h4
            className="font-semibold leading-[20px] text-[var(--chatbot-ink)] dark:text-white mb-1 line-clamp-2"
            style={{ fontSize: "var(--chatbot-text-15)" }}
          >
            {productName}
          </h4>

          {/* Price on one line */}
          <div className="flex items-baseline gap-2 mb-1">
            {unitPrice && (
              <>
                <span
                  className="font-semibold text-[var(--chatbot-ink)] dark:text-white whitespace-nowrap"
                  style={{
                    fontSize: "var(--chatbot-text-17)",
                    fontFeatureSettings: '"tnum"',
                  }}
                >
                  {currency} {finalPrice?.toLocaleString()}
                </span>
                {discountPercentage && discountPercentage > 0 && (
                  <span
                    className="text-[var(--chatbot-muted)] line-through whitespace-nowrap"
                    style={{
                      fontSize: "var(--chatbot-text-13)",
                      fontFeatureSettings: '"tnum"',
                    }}
                  >
                    {currency} {unitPrice.toLocaleString()}
                  </span>
                )}
                <span
                  className="text-[var(--chatbot-muted)] whitespace-nowrap"
                  style={{ fontSize: "var(--chatbot-text-13)" }}
                >
                  / {unit}
                </span>
              </>
            )}
          </div>

          {/* Quantity Stepper + Add Button */}
          {inStock ? (
            <div className="flex items-center gap-2 mt-2">
              {/* Quantity Stepper */}
              <div className="flex items-center bg-[var(--chatbot-background)] dark:bg-[var(--chatbot-muted)] rounded-[var(--chatbot-radius-12)] border border-gray-200 dark:border-[var(--chatbot-muted)]">
                <button
                  type="button"
                  onClick={handleDecrement}
                  disabled={quantity <= minQty}
                  className="p-2 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors rounded-l-[var(--chatbot-radius-12)]"
                  style={{ minWidth: "36px", minHeight: "36px" }}
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" strokeWidth={2} />
                </button>
                <span
                  className="px-3 font-semibold text-[var(--chatbot-ink)] dark:text-white min-w-[44px] text-center"
                  style={{
                    fontSize: "var(--chatbot-text-15)",
                    fontFeatureSettings: '"tnum"',
                  }}
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={handleIncrement}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors rounded-r-[var(--chatbot-radius-12)]"
                  style={{ minWidth: "36px", minHeight: "36px" }}
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>

              {/* Add Button - min 44px tap target */}
              <button
                onClick={handleAddToCart}
                disabled={isLoading}
                className="flex-1 text-white font-semibold rounded-[var(--chatbot-radius-12)] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                style={{
                  minHeight: "36px",
                  fontSize: "var(--chatbot-text-15)",
                  backgroundColor: isLoading
                    ? "var(--chatbot-muted)"
                    : "var(--chatbot-brand-green)",
                  cursor: isLoading ? "not-allowed" : "pointer",
                }}
                onMouseEnter={(e) => {
                  if (!isLoading) {
                    e.currentTarget.style.backgroundColor =
                      "var(--chatbot-green-dark)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isLoading) {
                    e.currentTarget.style.backgroundColor =
                      "var(--chatbot-brand-green)";
                  }
                }}
                type="button"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Adding...</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" strokeWidth={2} />
                    <span>Add</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div
              className="mt-2 text-center py-2 bg-gray-100 dark:bg-gray-800 rounded-[var(--chatbot-radius-12)] text-[var(--chatbot-muted)] font-medium"
              style={{ fontSize: "var(--chatbot-text-13)" }}
            >
              Out of Stock
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
