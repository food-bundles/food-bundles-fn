/**
 * ProductCard
 *
 * Rich card display for product data returned by the AI.
 * Shows product image, name, price, and add-to-cart button.
 * Updated with FoodBundles design system.
 */

"use client";

import React from "react";
import Image from "next/image";
import { ShoppingCart, Package } from "lucide-react";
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
  };
  onAddToCart?: (productId: string) => void;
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
  } = product;

  const finalPrice =
    unitPrice && discountPercentage
      ? unitPrice * (1 - discountPercentage / 100)
      : unitPrice;

  const handleAddToCart = async () => {
    if (!onAddToCart || !inStock) return;

    setIsLoading(true);
    try {
      await onAddToCart(id);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[var(--chatbot-ink)] rounded-[var(--chatbot-radius-20)] border border-gray-200 dark:border-[var(--chatbot-muted)] overflow-hidden hover:shadow-md transition-shadow">
      {/* Product Image - Phase 4: Fixed to 4:3 aspect ratio, max 120px, lazy loading */}
      <div
        className="relative w-full"
        style={{ paddingTop: "75%", maxHeight: "120px" }}
      >
        {/* 4:3 aspect ratio = 75% padding */}
        <div className="absolute inset-0 bg-[var(--chatbot-background)] dark:bg-[var(--chatbot-green-dark)]">
          {productImage ? (
            <Image
              src={productImage}
              alt={productName}
              fill
              className="object-contain p-2"
              sizes="(max-width: 768px) 50vw, 200px"
              loading="lazy"
              placeholder="blur"
              blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIwIiBoZWlnaHQ9IjI0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzIwIiBoZWlnaHQ9IjI0MCIgZmlsbD0iI0Y0RjZGNSIvPjwvc3ZnPg=="
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fallback = e.currentTarget.parentElement?.querySelector(
                  ".fallback-icon",
                ) as HTMLElement;
                if (fallback) fallback.style.display = "flex";
              }}
            />
          ) : null}
          {/* Fallback icon - shown if no image or image error */}
          <div
            className={`h-full flex items-center justify-center fallback-icon ${productImage ? "hidden" : ""}`}
          >
            <Package
              className="w-12 h-12 text-[var(--chatbot-muted)]"
              strokeWidth={2}
            />
          </div>

          {/* Discount Badge - Phase 4: Green tint with green-dark text */}
          {discountPercentage && discountPercentage > 0 && (
            <div
              className="absolute top-2 right-2 px-3 py-1.5 rounded-[var(--chatbot-radius-12)] font-semibold"
              style={{
                backgroundColor: "var(--chatbot-green-tint)",
                color: "var(--chatbot-green-dark)",
                fontSize: "var(--chatbot-text-13)",
              }}
            >
              -{discountPercentage}%
            </div>
          )}

          {/* Stock Status */}
          {!inStock && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span
                className="bg-[var(--chatbot-ink)] text-white px-4 py-2 rounded-[var(--chatbot-radius-16)] font-medium"
                style={{ fontSize: "var(--chatbot-text-15)" }}
              >
                Out of Stock
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <h4
          className="font-semibold leading-[22px] text-[var(--chatbot-ink)] dark:text-white mb-2 line-clamp-2"
          style={{ fontSize: "var(--chatbot-text-17)" }}
        >
          {productName}
        </h4>

        {/* Phase 4: Fixed price format - currency FIRST */}
        <div className="flex items-baseline gap-2 mb-1">
          {unitPrice && (
            <>
              <span
                className="font-semibold text-[var(--chatbot-ink)] dark:text-white"
                style={{
                  fontSize: "var(--chatbot-text-20)",
                  fontFeatureSettings: '"tnum"',
                }}
              >
                {currency} {finalPrice?.toLocaleString()}
              </span>
              {discountPercentage && discountPercentage > 0 && (
                <span
                  className="text-[var(--chatbot-muted)] line-through"
                  style={{
                    fontSize: "var(--chatbot-text-13)",
                    fontFeatureSettings: '"tnum"',
                  }}
                >
                  {currency} {unitPrice.toLocaleString()}
                </span>
              )}
            </>
          )}
        </div>
        <span
          className="text-[var(--chatbot-muted)] block mb-3"
          style={{ fontSize: "var(--chatbot-text-13)" }}
        >
          per {unit}
        </span>

        {/* Add to Cart Button - Phase 4: Single word "Add", min 44px tap target */}
        <button
          onClick={handleAddToCart}
          disabled={!inStock || isLoading}
          className="w-full text-white font-semibold rounded-[var(--chatbot-radius-16)] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          style={{
            minHeight: "var(--chatbot-tap-min)",
            fontSize: "var(--chatbot-text-17)",
            backgroundColor:
              !inStock || isLoading
                ? "var(--chatbot-muted)"
                : "var(--chatbot-brand-green)",
            cursor: !inStock || isLoading ? "not-allowed" : "pointer",
          }}
          onMouseEnter={(e) => {
            if (inStock && !isLoading) {
              e.currentTarget.style.backgroundColor =
                "var(--chatbot-green-dark)";
            }
          }}
          onMouseLeave={(e) => {
            if (inStock && !isLoading) {
              e.currentTarget.style.backgroundColor =
                "var(--chatbot-brand-green)";
            }
          }}
          type="button"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Adding...</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-5 h-5" strokeWidth={2} />
              <span>{inStock ? "Add" : "Out of Stock"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
