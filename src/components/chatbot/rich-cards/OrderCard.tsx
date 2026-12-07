/**
 * OrderCard
 *
 * Order details display with FoodBundles design system.
 */

import React from "react";
import {
  Package,
  MapPin,
  Calendar,
  CreditCard,
  CheckCircle,
  Clock,
  XCircle,
  Truck,
} from "lucide-react";

interface OrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface OrderCardProps {
  orderId: string;
  status: "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  items: OrderItem[];
  subtotal: number;
  deliveryFee?: number;
  total: number;
  currency?: string;
  deliveryAddress?: string;
  paymentMethod?: string;
  orderDate: string;
  estimatedDelivery?: string;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  orderId,
  status,
  items,
  subtotal,
  deliveryFee = 0,
  total,
  currency = "RWF",
  deliveryAddress,
  paymentMethod,
  orderDate,
  estimatedDelivery,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case "PENDING":
        return {
          color: "text-[#0E1A14] dark:text-white",
          bgColor: "bg-[#FFF4DB]",
          borderColor: "border-[#FFF4DB]",
          icon: Clock,
          label: "Pending",
        };
      case "PROCESSING":
        return {
          color: "text-[#0F6B4C]",
          bgColor: "bg-[#E6F2EC]",
          borderColor: "border-[#E6F2EC]",
          icon: Package,
          label: "Processing",
        };
      case "SHIPPED":
        return {
          color: "text-[#0F6B4C]",
          bgColor: "bg-[#E6F2EC]",
          borderColor: "border-[#E6F2EC]",
          icon: Truck,
          label: "Shipped",
        };
      case "DELIVERED":
        return {
          color: "text-[#0F6B4C]",
          bgColor: "bg-[#E6F2EC]",
          borderColor: "border-[#E6F2EC]",
          icon: CheckCircle,
          label: "Delivered",
        };
      case "CANCELLED":
        return {
          color: "text-[#B42318]",
          bgColor: "bg-[#B42318]/10",
          borderColor: "border-[#B42318]/20",
          icon: XCircle,
          label: "Cancelled",
        };
      default:
        return {
          color: "text-[#0E1A14]",
          bgColor: "bg-[#F4F6F5]",
          borderColor: "border-gray-200",
          icon: Package,
          label: status,
        };
    }
  };

  const statusConfig = getStatusConfig();
  const StatusIcon = statusConfig.icon;

  return (
    <div className="bg-white dark:bg-[#0E1A14] rounded-[20px] border border-gray-200 dark:border-[#5B6B63] overflow-hidden">
      {/* Header with Order ID and Status */}
      <div className="px-5 py-4 border-b border-gray-200 dark:border-[#5B6B63]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-[13px] text-[#5B6B63]">Order ID</p>
            <p
              className="font-semibold text-[17px] text-[#0E1A14] dark:text-white mt-0.5"
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              {orderId}
            </p>
          </div>
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-[12px] ${statusConfig.bgColor} border ${statusConfig.borderColor}`}
          >
            <StatusIcon
              className={`w-5 h-5 ${statusConfig.color}`}
              strokeWidth={2}
            />
            <span className={`font-semibold text-[15px] ${statusConfig.color}`}>
              {statusConfig.label}
            </span>
          </div>
        </div>
      </div>

      {/* Order Info */}
      <div className="p-5 space-y-4 border-b border-gray-200 dark:border-[#5B6B63]">
        <div className="flex items-start gap-3">
          <Calendar
            className="w-5 h-5 text-[#5B6B63] mt-0.5 flex-shrink-0"
            strokeWidth={2}
          />
          <div>
            <p className="text-[13px] text-[#5B6B63]">Order Date</p>
            <p className="font-medium text-[15px] text-[#0E1A14] dark:text-white mt-0.5">
              {new Date(orderDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </div>

        {estimatedDelivery && (
          <div className="flex items-start gap-3">
            <Truck
              className="w-5 h-5 text-[#5B6B63] mt-0.5 flex-shrink-0"
              strokeWidth={2}
            />
            <div>
              <p className="text-[13px] text-[#5B6B63]">Estimated Delivery</p>
              <p className="font-medium text-[15px] text-[#0E1A14] dark:text-white mt-0.5">
                {new Date(estimatedDelivery).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        )}

        {deliveryAddress && (
          <div className="flex items-start gap-3">
            <MapPin
              className="w-5 h-5 text-[#5B6B63] mt-0.5 flex-shrink-0"
              strokeWidth={2}
            />
            <div>
              <p className="text-[13px] text-[#5B6B63]">Delivery Address</p>
              <p className="font-medium text-[15px] text-[#0E1A14] dark:text-white mt-0.5">
                {deliveryAddress}
              </p>
            </div>
          </div>
        )}

        {paymentMethod && (
          <div className="flex items-start gap-3">
            <CreditCard
              className="w-5 h-5 text-[#5B6B63] mt-0.5 flex-shrink-0"
              strokeWidth={2}
            />
            <div>
              <p className="text-[13px] text-[#5B6B63]">Payment Method</p>
              <p className="font-medium text-[15px] text-[#0E1A14] dark:text-white mt-0.5">
                {paymentMethod}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Order Items */}
      <div className="p-5 border-b border-gray-200 dark:border-[#5B6B63]">
        <h4 className="font-semibold text-[17px] text-[#0E1A14] dark:text-white mb-3">
          Order Items
        </h4>
        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={index}
              className="flex justify-between items-start text-[15px]"
            >
              <div className="flex-1">
                <span className="text-[#0E1A14] dark:text-white font-medium">
                  {item.productName}
                </span>
                <span
                  className="text-[#5B6B63] ml-2"
                  style={{ fontFeatureSettings: '"tnum"' }}
                >
                  × {item.quantity}
                </span>
              </div>
              <span
                className="font-semibold text-[#0E1A14] dark:text-white ml-4"
                style={{ fontFeatureSettings: '"tnum"' }}
              >
                {currency} {item.totalPrice.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Order Summary */}
      <div className="bg-[#F4F6F5] dark:bg-[#0A4F38]/30 px-5 py-4 space-y-3">
        <div className="flex justify-between text-[15px]">
          <span className="text-[#5B6B63]">Subtotal</span>
          <span
            className="text-[#0E1A14] dark:text-white font-medium"
            style={{ fontFeatureSettings: '"tnum"' }}
          >
            {currency} {subtotal.toLocaleString()}
          </span>
        </div>
        {deliveryFee > 0 && (
          <div className="flex justify-between text-[15px]">
            <span className="text-[#5B6B63]">Delivery Fee</span>
            <span
              className="text-[#0E1A14] dark:text-white font-medium"
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              {currency} {deliveryFee.toLocaleString()}
            </span>
          </div>
        )}
        <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-[#5B6B63]">
          <span className="font-semibold text-[20px] text-[#0E1A14] dark:text-white">
            Total
          </span>
          <span
            className="text-[26px] font-bold text-[#0F6B4C] dark:text-[#E6F2EC]"
            style={{ fontFeatureSettings: '"tnum"', letterSpacing: "-0.02em" }}
          >
            {currency} {total.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
};
