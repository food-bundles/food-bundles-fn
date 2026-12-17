/**
 * ProductGrid
 *
 * Grid layout for displaying multiple products.
 * Updated with FoodBundles design system (20px gap).
 */

"use client";

import React from "react";
import { ProductCard } from "./ProductCard";

interface Product {
  id: string;
  productName: string;
  currency: string;
  unit: string;
  inStock: boolean;
  productImage?: string;
  unitPrice?: number;
  discountPercentage?: number;
  minQty?: number;
}

interface ProductGridProps {
  products: Product[];
  onAddToCart?: (productId: string, quantity: number) => void;
}

export function ProductGrid({ products, onAddToCart }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="bg-[#F4F6F5] dark:bg-[#0E1A14] rounded-[20px] p-8 text-center">
        <p className="text-[15px] text-[#5B6B63]">No products available</p>
      </div>
    );
  }

  // Phase 5: Fully responsive grid - 1 column on mobile, 2 on larger screens
  // No min-width to prevent horizontal scroll
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  );
}
