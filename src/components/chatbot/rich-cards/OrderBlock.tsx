/**
 * OrderBlock - F7
 *
 * Display single order details with items list.
 * Per AI-V2-PLAN.md section 3.
 */

"use client";

import React from "react";
import Image from "next/image";
import { Package } from "lucide-react";
import "@/styles/chatbot-tokens.css";

interface OrderBlockProps {
  order: {
    orderNumber: string;
    status: string;
    paymentStatus?: string;
    total: number;
    currency: string;
    createdAt: string;
    items: Array<{
      id: string;
      name: string;
      quantity: number;
      unitPrice: number;
      subtotal: number;
      image?: string;
    }>;
  };
}

export function OrderBlock({ order }: OrderBlockProps) {
  const statusColor =
    order.status === "DELIVERED" || order.status === "COMPLETED"
      ? "var(--chatbot-brand-green)"
      : order.status === "PENDING"
        ? "#F59E0B"
        : order.status === "CANCELLED"
          ? "#EF4444"
          : "var(--chatbot-muted)";

  return (
    <div className="bg-white dark:bg-[var(--chatbot-ink)] rounded-[var(--chatbot-radius-20)] border border-gray-200 dark:border-[var(--chatbot-muted)] overflow-hidden">
      {/* Order Header */}
      <div className="p-4 border-b border-gray-200 dark:border-[var(--chatbot-muted)]">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p
              className="font-semibold text-[var(--chatbot-ink)] dark:text-white"
              style={{ fontSize: "var(--chatbot-text-17)" }}
            >
              Order #{order.orderNumber}
            </p>
            <p
              className="text-[var(--chatbot-muted)] mt-1"
              style={{ fontSize: "var(--chatbot-text-13)" }}
            >
              {new Date(order.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
          <div
            className="px-3 py-1.5 rounded-[var(--chatbot-radius-12)] font-medium"
            style={{
              backgroundColor: `${statusColor}20`,
              color: statusColor,
              fontSize: "var(--chatbot-text-13)",
            }}
          >
            {order.status}
          </div>
        </div>

        {order.paymentStatus && (
          <p
            className="text-[var(--chatbot-muted)]"
            style={{ fontSize: "var(--chatbot-text-13)" }}
          >
            Payment: {order.paymentStatus}
          </p>
        )}
      </div>

      {/* Items List */}
      <div className="p-4 space-y-3">
        {order.items.map((item) => (
          <div key={item.id} className="flex gap-3">
            {/* Item Image */}
            <div
              className="relative flex-shrink-0 bg-[var(--chatbot-background)] dark:bg-[var(--chatbot-green-dark)] rounded-[var(--chatbot-radius-12)] overflow-hidden"
              style={{ width: "48px", height: "48px" }}
            >
              {item.image ? (
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  className="object-contain p-1"
                  sizes="48px"
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <Package
                    className="w-6 h-6 text-[var(--chatbot-muted)]"
                    strokeWidth={2}
                  />
                </div>
              )}
            </div>

            {/* Item Details */}
            <div className="flex-1 min-w-0">
              <p
                className="font-medium text-[var(--chatbot-ink)] dark:text-white line-clamp-1"
                style={{ fontSize: "var(--chatbot-text-15)" }}
              >
                {item.name}
              </p>
              <p
                className="text-[var(--chatbot-muted)]"
                style={{ fontSize: "var(--chatbot-text-13)" }}
              >
                Qty: {item.quantity} × {order.currency}{" "}
                {item.unitPrice.toLocaleString()}
              </p>
            </div>

            {/* Item Subtotal */}
            <p
              className="font-semibold text-[var(--chatbot-ink)] dark:text-white whitespace-nowrap"
              style={{
                fontSize: "var(--chatbot-text-15)",
                fontFeatureSettings: '"tnum"',
              }}
            >
              {order.currency} {item.subtotal.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* Order Total */}
      <div
        className="p-4 border-t border-gray-200 dark:border-[var(--chatbot-muted)] bg-[var(--chatbot-background)] dark:bg-[var(--chatbot-muted)]"
      >
        <div className="flex justify-between items-center">
          <p
            className="font-semibold text-[var(--chatbot-ink)] dark:text-white"
            style={{ fontSize: "var(--chatbot-text-17)" }}
          >
            Total
          </p>
          <p
            className="font-bold text-[var(--chatbot-ink)] dark:text-white"
            style={{
              fontSize: "var(--chatbot-text-20)",
              fontFeatureSettings: '"tnum"',
            }}
          >
            {order.currency} {order.total.toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
}
