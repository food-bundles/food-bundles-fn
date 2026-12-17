/**
 * OrderListBlock - F7
 *
 * Display list of orders (summary cards).
 * Per AI-V2-PLAN.md section 3.
 */

"use client";

import React from "react";
import "@/styles/chatbot-tokens.css";

interface OrderListBlockProps {
  orders: Array<{
    orderNumber: string;
    status: string;
    total: number;
    createdAt: string;
    itemCount?: number;
  }>;
}

export function OrderListBlock({ orders }: OrderListBlockProps) {
  if (orders.length === 0) {
    return (
      <div className="bg-[var(--chatbot-background)] dark:bg-[var(--chatbot-ink)] rounded-[var(--chatbot-radius-20)] p-6 text-center">
        <p
          className="text-[var(--chatbot-muted)]"
          style={{ fontSize: "var(--chatbot-text-15)" }}
        >
          No orders found
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const statusColor =
          order.status === "DELIVERED" || order.status === "COMPLETED"
            ? "var(--chatbot-brand-green)"
            : order.status === "PENDING"
              ? "#F59E0B"
              : order.status === "CANCELLED"
                ? "#EF4444"
                : "var(--chatbot-muted)";

        return (
          <div
            key={order.orderNumber}
            className="bg-white dark:bg-[var(--chatbot-ink)] rounded-[var(--chatbot-radius-20)] border border-gray-200 dark:border-[var(--chatbot-muted)] p-4"
          >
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

            <div className="flex justify-between items-center mt-3">
              <p
                className="font-bold text-[var(--chatbot-ink)] dark:text-white"
                style={{
                  fontSize: "var(--chatbot-text-20)",
                  fontFeatureSettings: '"tnum"',
                }}
              >
                RWF {order.total.toLocaleString()}
              </p>
              {order.itemCount && (
                <p
                  className="text-[var(--chatbot-muted)]"
                  style={{ fontSize: "var(--chatbot-text-13)" }}
                >
                  {order.itemCount} item{order.itemCount > 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
