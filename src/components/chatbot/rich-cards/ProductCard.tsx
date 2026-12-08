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
    <div className="bg-white dark:bg-[#0E1A14] rounded-[20px] border border-gray-200 dark:border-[#5B6B63] overflow-hidden hover:shadow-md transition-shadow">
      {/* Product Image - Phase 4: Fixed to 4:3 aspect ratio, max 120px, lazy loading */}
      <div
        className="relative w-full"
        style={{ paddingTop: "75%", maxHeight: "120px" }}
      >
        {/* 4:3 aspect ratio = 75% padding */}
        <div className="absolute inset-0 bg-[#F4F6F5] dark:bg-[#0A4F38]">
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
            <Package className="w-12 h-12 text-[#5B6B63]" strokeWidth={2} />
          </div>

          {/* Discount Badge - Phase 4: Green tint with green-dark text */}
          {discountPercentage && discountPercentage > 0 && (
            <div className="absolute top-2 right-2 bg-[#E6F2EC] text-[#0A4F38] text-[13px] px-3 py-1.5 rounded-[12px] font-semibold">
              -{discountPercentage}%
            </div>
          )}

          {/* Stock Status */}
          {!inStock && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="bg-[#0E1A14] text-white px-4 py-2 rounded-[16px] text-[15px] font-medium">
                Out of Stock
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <h4 className="font-semibold text-[17px] leading-[22px] text-[#0E1A14] dark:text-white mb-2 line-clamp-2">
          {productName}
        </h4>

        {/* Phase 4: Fixed price format - currency FIRST */}
        <div className="flex items-baseline gap-2 mb-1">
          {unitPrice && (
            <>
              <span
                className="text-[20px] font-semibold text-[#0E1A14] dark:text-white"
                style={{ fontFeatureSettings: '"tnum"' }}
              >
                {currency} {finalPrice?.toLocaleString()}
              </span>
              {discountPercentage && discountPercentage > 0 && (
                <span
                  className="text-[13px] text-[#5B6B63] line-through"
                  style={{ fontFeatureSettings: '"tnum"' }}
                >
                  {currency} {unitPrice.toLocaleString()}
                </span>
              )}
            </>
          )}
        </div>
        <span className="text-[13px] text-[#5B6B63] block mb-3">
          per {unit}
        </span>

        {/* Add to Cart Button - Phase 4: Single word "Add", min 44px tap target */}
        <button
          onClick={handleAddToCart}
          disabled={!inStock || isLoading}
          className="w-full min-h-[44px] bg-[#0F6B4C] hover:bg-[#0A4F38] disabled:bg-[#5B6B63] disabled:cursor-not-allowed text-white font-semibold text-[17px] rounded-[16px] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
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
