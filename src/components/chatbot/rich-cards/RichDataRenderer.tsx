/**
 * RichDataRenderer
 *
 * Phase 1: Renders validated DataBlock from separate data field.
 * NO JSON fallback - invalid/unknown data shows friendly error message.
 */

import React from "react";
import type { DataBlock } from "@/lib/ai/types";
import { ProductGrid } from "./ProductGrid";
import { CartSummaryCard } from "./CartSummaryCard";
import { OrderBlock } from "./OrderBlock";
import { OrderListBlock } from "./OrderListBlock";
import { LinkListBlock } from "./LinkListBlock";
import { AlertCircle } from "lucide-react";

interface RichDataRendererProps {
  data: DataBlock;
  onAddToCart?: (productId: string, quantity: number) => void;
  onRemoveCartItem?: (itemId: string) => void;
  onUpdateQuantity?: (itemId: string, quantity: number) => void;
}

export const RichDataRenderer: React.FC<RichDataRendererProps> = ({
  data,
  onAddToCart,
  onRemoveCartItem,
  onUpdateQuantity,
}) => {
  // Phase 1: Handle typed data blocks
  switch (data.type) {
    case "products":
      return <ProductGrid products={data.products} onAddToCart={onAddToCart} />;

    case "cart":
      return (
        <CartSummaryCard
          items={data.items}
          subtotal={data.totalAmount}
          onRemoveItem={onRemoveCartItem}
          onUpdateQuantity={onUpdateQuantity}
        />
      );

    case "orders":
      // Legacy: orders block used for list
      return (
        <div className="space-y-3">
          {data.orders.map((order) => (
            <div
              key={order.id}
              className="bg-white dark:bg-[#0E1A14] rounded-[20px] border border-gray-200 dark:border-[#5B6B63] p-4"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-semibold text-[17px] text-[#0E1A14] dark:text-white">
                    Order #{order.orderNumber}
                  </p>
                  <p className="text-[13px] text-[#5B6B63]">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-[#E6F2EC] text-[#0F6B4C] px-3 py-1.5 rounded-[12px] text-[13px] font-medium">
                  {order.status}
                </div>
              </div>
              <p
                className="text-[20px] font-semibold text-[#0E1A14] dark:text-white"
                style={{ fontFeatureSettings: '"tnum"' }}
              >
                {order.totalAmount.toLocaleString()} RWF
              </p>
              {order.itemCount && (
                <p className="text-[13px] text-[#5B6B63] mt-1">
                  {order.itemCount} item{order.itemCount > 1 ? "s" : ""}
                </p>
              )}
            </div>
          ))}
        </div>
      );

    // F7: New block types
    case "order":
      return <OrderBlock order={data} />;

    case "order_list":
      return <OrderListBlock orders={data.orders} />;

    case "link_list":
      return <LinkListBlock links={data.links} />;

    case "error":
      // Phase 1: Friendly error message, NEVER raw JSON
      return (
        <div className="bg-[#FFF4DB] rounded-[20px] p-4 border border-[#F59E0B]">
          <div className="flex items-start gap-2">
            <AlertCircle
              className="w-5 h-5 text-[#B42318] flex-shrink-0 mt-0.5"
              strokeWidth={2}
            />
            <div>
              <p className="text-[15px] font-medium text-[#0E1A14] mb-1">
                Unable to display results
              </p>
              <p className="text-[13px] text-[#5B6B63]">
                {data.message ||
                  "The data format is not recognized. Please try again."}
              </p>
            </div>
          </div>
        </div>
      );

    default:
      // Should never happen with TypeScript, but handle gracefully
      return (
        <div className="bg-[#FFF4DB] rounded-[20px] p-4">
          <p className="text-[15px] text-[#0E1A14]">
            Unable to display this content.
          </p>
        </div>
      );
  }
};
