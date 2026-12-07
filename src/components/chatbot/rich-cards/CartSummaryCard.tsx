/**
 * CartSummaryCard
 *
 * Shopping cart display with FoodBundles design system.
 */

import React from "react";
import { ShoppingCart, Trash2 } from "lucide-react";

interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency?: string;
}

interface CartSummaryCardProps {
  items: CartItem[];
  subtotal: number;
  currency?: string;
  onRemoveItem?: (itemId: string) => void;
  onUpdateQuantity?: (itemId: string, quantity: number) => void;
}

export const CartSummaryCard: React.FC<CartSummaryCardProps> = ({
  items,
  subtotal,
  currency = "RWF",
  onRemoveItem,
  onUpdateQuantity,
}) => {
  if (items.length === 0) {
    return (
      <div className="bg-[#F4F6F5] dark:bg-[#0E1A14] rounded-[20px] p-8 text-center">
        <ShoppingCart
          className="w-12 h-12 mx-auto mb-3 text-[#5B6B63]"
          strokeWidth={2}
        />
        <p className="text-[15px] text-[#5B6B63]">Your cart is empty</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#0E1A14] rounded-[20px] border border-gray-200 dark:border-[#5B6B63] overflow-hidden">
      {/* Header */}
      <div className="bg-[#E6F2EC] dark:bg-[#0A4F38] px-5 py-4 border-b border-gray-200 dark:border-[#5B6B63]">
        <div className="flex items-center gap-2">
          <ShoppingCart
            className="w-5 h-5 text-[#0F6B4C] dark:text-[#E6F2EC]"
            strokeWidth={2}
          />
          <h3 className="font-semibold text-[20px] text-[#0E1A14] dark:text-white">
            Shopping Cart ({items.length})
          </h3>
        </div>
      </div>

      {/* Cart Items */}
      <div className="divide-y divide-gray-200 dark:divide-[#5B6B63]">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-5 hover:bg-[#F4F6F5] dark:hover:bg-[#0A4F38]/30 transition-colors"
          >
            <div className="flex gap-3">
              {item.productImage && (
                <img
                  src={item.productImage}
                  alt={item.productName}
                  className="w-16 h-16 object-cover rounded-[16px] flex-shrink-0 bg-[#F4F6F5]"
                />
              )}

              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-[17px] text-[#0E1A14] dark:text-white truncate leading-[22px]">
                  {item.productName}
                </h4>
                <p
                  className="text-[13px] text-[#5B6B63] mt-1"
                  style={{ fontFeatureSettings: '"tnum"' }}
                >
                  {currency} {item.unitPrice.toLocaleString()} × {item.quantity}
                </p>

                {onUpdateQuantity && (
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() =>
                        onUpdateQuantity(
                          item.id,
                          Math.max(1, item.quantity - 1),
                        )
                      }
                      className="w-11 h-11 rounded-[12px] bg-[#F4F6F5] dark:bg-[#5B6B63] hover:bg-[#E6F2EC] dark:hover:bg-[#0A4F38] flex items-center justify-center text-[#0E1A14] dark:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={item.quantity <= 1}
                    >
                      <span className="text-[20px] font-semibold leading-none">
                        −
                      </span>
                    </button>
                    <span
                      className="text-[17px] font-medium min-w-[3ch] text-center text-[#0E1A14] dark:text-white"
                      style={{ fontFeatureSettings: '"tnum"' }}
                    >
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        onUpdateQuantity(item.id, item.quantity + 1)
                      }
                      className="w-11 h-11 rounded-[12px] bg-[#F4F6F5] dark:bg-[#5B6B63] hover:bg-[#E6F2EC] dark:hover:bg-[#0A4F38] flex items-center justify-center text-[#0E1A14] dark:text-white transition-colors"
                    >
                      <span className="text-[20px] font-semibold leading-none">
                        +
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <div className="text-right flex flex-col justify-between items-end">
                <p
                  className="font-semibold text-[17px] text-[#0E1A14] dark:text-white"
                  style={{ fontFeatureSettings: '"tnum"' }}
                >
                  {currency} {item.totalPrice.toLocaleString()}
                </p>
                {onRemoveItem && (
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="text-[#B42318] hover:text-[#B42318]/80 transition-colors mt-auto p-2"
                    title="Remove item"
                  >
                    <Trash2 className="w-5 h-5" strokeWidth={2} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer - Subtotal */}
      <div className="bg-[#F4F6F5] dark:bg-[#0A4F38]/30 px-5 py-4 border-t border-gray-200 dark:border-[#5B6B63]">
        <div className="flex justify-between items-center">
          <span className="font-semibold text-[20px] text-[#0E1A14] dark:text-white">
            Subtotal
          </span>
          <span
            className="text-[26px] font-bold text-[#0F6B4C] dark:text-[#E6F2EC]"
            style={{ fontFeatureSettings: '"tnum"', letterSpacing: "-0.02em" }}
          >
            {currency} {subtotal.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
};
