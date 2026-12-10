/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, Copy, Check, RefreshCw, Download, MoreHorizontal, RotateCcw, Share2, Link2, Pencil, Receipt } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "VOUCHER_CREDIT";

export type Order = {
  id: string;
  orderId: string;
  customerName: string;
  orderedDate: string;
  items: string;
  itemsArray?: any[];
  totalAmount: number;
  deliveryAddress: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  originalData?: any;
};

const getStatusColor = (status: OrderStatus) => {
  switch (status) {
    case "PENDING":
      return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
    case "CONFIRMED":
      return "bg-blue-100 text-blue-800 hover:bg-blue-200";
    case "PREPARING":
      return "bg-orange-100 text-orange-800 hover:bg-orange-200";
    case "READY":
      return "bg-purple-100 text-purple-800 hover:bg-purple-200";
    case "IN_TRANSIT":
      return "bg-indigo-100 text-indigo-800 hover:bg-indigo-200";
    case "DELIVERED":
      return "bg-green-100 text-green-800 hover:bg-green-200";
    case "CANCELLED":
      return "bg-red-100 text-red-800 hover:bg-red-200";
    case "REFUNDED":
      return "bg-gray-100 text-gray-800 hover:bg-gray-200";
    default:
      return "bg-gray-100 text-gray-800 hover:bg-gray-200";
  }
};

const getPaymentStatusColor = (status: PaymentStatus) => {
  switch (status) {
    case "PENDING":
      return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
    case "PROCESSING":
      return "bg-blue-100 text-blue-800 hover:bg-blue-200";
    case "COMPLETED":
      return "bg-green-100 text-green-800 hover:bg-green-200";
    case "FAILED":
      return "bg-red-100 text-red-800 hover:bg-red-200";
    case "CANCELLED":
      return "bg-gray-100 text-gray-800 hover:bg-gray-200";
    case "REFUNDED":
      return "bg-orange-100 text-orange-800 hover:bg-orange-200";
    case "VOUCHER_CREDIT":
      return "bg-purple-100 text-purple-800 hover:bg-purple-200";
    default:
      return "bg-gray-100 text-gray-800 hover:bg-gray-200";
  }
};

const getPaymentStatusLabel = (status: PaymentStatus) => {
  switch (status) {
    case "COMPLETED":
      return "Paid";
    case "PENDING":
      return "Pending";
    case "PROCESSING":
      return "Processing";
    case "FAILED":
      return "Failed";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
    case "VOUCHER_CREDIT":
      return "Voucher credit";
    default:
      return status;
  }
};

const getOrderStatusLabel = (status: OrderStatus) => {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "CONFIRMED":
      return "Confirmed";
    case "PREPARING":
      return "Preparing";
    case "READY":
      return "Ready";
    case "IN_TRANSIT":
      return "In Transit";
    case "DELIVERED":
      return "Delivered";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
    default:
      return status;
  }
};

const isMapCoordinates = (address: string): boolean => {
  if (!address) return false;

  const coordPattern = /^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/;
  const labeledCoordPattern = /(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/;

  return coordPattern.test(address.trim()) || labeledCoordPattern.test(address);
};

const extractCoordinates = (address: string): string => {
  const match = address.match(/(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/);
  return match ? `${match[1]}, ${match[2]}` : address;
};

// Helper function to generate receipt HTML
export const generateReceiptHTML = (order: Order) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Order Receipt - ${order.orderId}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
          max-width: 800px; 
          margin: 0 auto; 
          padding: 20px;
          background: #f8fffe;
        }
        .receipt-container {
          background: white;
          border-radius: 12px;
          padding: 30px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          border: 2px solid #22c55e;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #22c55e;
        }
        .logo {
          width: 60px;
          height: 60px;
          margin: 0 auto 15px;
          background: #22c55e;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 24px;
        }
        .header h1 {
          font-size: 28px;
          color: #22c55e;
          margin-bottom: 5px;
        }
        .header p {
          color: #64748b;
          font-size: 16px;
        }
        .order-info {
          margin-bottom: 30px;
        }
        .order-info h2 {
          font-size: 20px;
          color: #1f2937;
          margin-bottom: 20px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 10px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 20px;
        }
        .info-item {
          background: #f8fafc;
          padding: 15px;
          border-radius: 8px;
          border-left: 4px solid #22c55e;
        }
        .info-label {
          font-size: 12px;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 5px;
        }
        .info-value {
          font-size: 14px;
          color: #1f2937;
          font-weight: 600;
        }
        .items-section {
          margin-bottom: 30px;
        }
        .items-section h3 {
          font-size: 18px;
          color: #1f2937;
          margin-bottom: 15px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 10px;
        }
        .items-container {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        .item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 15px 20px;
          border-bottom: 1px solid #f3f4f6;
        }
        .item:last-child {
          border-bottom: none;
        }
        .item-name {
          font-size: 14px;
          color: #1f2937;
        }
        .item-price {
          font-size: 14px;
          font-weight: 600;
          color: #1f2937;
        }
        .total-section {
          background: #f0fdf4;
          padding: 20px;
          border-radius: 8px;
          border: 2px solid #22c55e;
          text-align: right;
        }
        .total-label {
          font-size: 16px;
          color: #64748b;
          margin-bottom: 5px;
        }
        .total-amount {
          font-size: 24px;
          font-weight: bold;
          color: #22c55e;
        }
        .footer {
          text-align: center;
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          color: #64748b;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="receipt-container">
        <div class="header">
          <div class="logo">FB</div>
          <h1>Food Bundle</h1>
          <p>Order Receipt</p>
        </div>
        
        <div class="order-info">
          <h2>Order Information</h2>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Order Number</div>
              <div class="info-value">#${order.orderId}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Order Date</div>
              <div class="info-value">${order.orderedDate}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Customer Name</div>
              <div class="info-value">${order.customerName}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Status</div>
              <div class="info-value">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</div>
            </div>
          </div>
          <div class="info-item">
            <div class="info-label">Delivery Address</div>
            <div class="info-value">${order.deliveryAddress}</div>
          </div>
        </div>
        
        <div class="items-section">
          <h3>Order Items</h3>
          <div class="items-container">
            <div class="item">
              <span class="item-name">${order.items}</span>
              <span class="item-price">${order.totalAmount} Rwf</span>
            </div>
            <div class="item" style="background: #f0fdf4; font-weight: bold;">
              <span class="item-name">Total</span>
              <span class="item-price" style="color: #22c55e; font-size: 16px;">${order.totalAmount} Rwf</span>
            </div>
          </div>
        </div>
        
        <div class="footer">
          <p>Thank you for choosing Food Bundle!</p>
          <p>Generated on ${new Date().toLocaleString()}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatTime = (date: string | Date) =>
  new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });


export const ordersColumns = (
  onView: (order: Order) => void,
  onDownload: (order: Order) => void,
  onReorder?: (order: Order) => void,
  actions?: {
    onShare?: (order: Order) => void;
    onSharePaymentLink?: (order: Order) => void;
    onRetryPayment?: (order: Order) => void;
    onEdit?: (order: Order) => void;
    onEbmSales?: (order: Order) => void;
  }
): ColumnDef<Order>[] => {
  const {
    onShare,
    onSharePaymentLink,
    onRetryPayment,
    onEdit,
    onEbmSales,
  } = actions ?? {};

  return [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "orderId",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 text-[13px]"
        >
          Order ID
        </Button>
      );
    },
    cell: ({ row }) => <div className="">{row.getValue("orderId")}</div>,
  },
  {
    accessorKey: "customerName",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium"
        >
          Name
        </Button>
      );
    },
    cell: ({ row }) => <div className="">{row.getValue("customerName")}</div>,
  },
  {
    accessorKey: "items",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 text-[13px]"
        >
          Date
        </Button>
      );
    },
    cell: ({ row }) => {
      // orderedDate is a date-only text (no time), so formatting a time from it
      // always gave 12:00 AM. Use the order's real creation timestamp.
      const date = row.original.originalData?.createdAt ?? row.original.orderedDate;

      return (
        <div className="text-sm text-gray-700">
          {formatDate(date)}
          <p className="text-xs text-gray-500">{formatTime(date)}</p>
        </div>
      );
    },
  },
  {
    accessorKey: "totalAmount",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-medium text-[13px]"
        >
          Total Amount
        </Button>
      );
    },
    cell: ({ row }) => {
      const order = row.original;
      const originalAmount = order.originalData?.originalAmount;
      const totalAmount = row.getValue("totalAmount") as number;
      const paymentMethod = order.originalData?.paymentMethod || order.originalData?.paymentMethodConfig?.name;
      
      const getPaymentMethodDisplay = (method: string) => {
        switch (method) {
          case "CASH":
            return "Prepaid";
          case "MOBILE_MONEY":
            return "MoMo";
          case "CARD":
            return "Card";
          case "VOUCHER":
            return "Voucher";
          default:
            return method || "N/A";
        }
      };

      return (
        <div className="font-medium">
          {originalAmount && originalAmount !== totalAmount ? (
            <div>
              <div className="text-green-600">{totalAmount} Rwf</div>
            </div>
          ) : (
            <div className="text-green-600">{totalAmount} Rwf</div>
          )}
          {paymentMethod && (
            <div className="text-xs text-gray-900 mt-1">
              via {getPaymentMethodDisplay(paymentMethod)}
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as OrderStatus;
      return (
        <Badge className={getStatusColor(status)}>
          {getOrderStatusLabel(status)}
        </Badge>
      );
    },
  },
  {
    accessorKey: "paymentStatus",
    header: "Payment Status",
    cell: ({ row }) => {
      const paymentStatus = row.original.paymentStatus;
      const paymentMethod = row.original.originalData?.paymentMethod;
      return (
        <div className="flex flex-col gap-1">
          <Badge className={getPaymentStatusColor(paymentStatus)}>
            {getPaymentStatusLabel(paymentStatus)}
          </Badge>
          {onRetryPayment && paymentStatus === "FAILED" && paymentMethod !== "VOUCHER" && (
            <button
              onClick={() => onRetryPayment(row.original)}
              className="text-xs text-green-700 hover:text-green-800 hover:underline flex items-center gap-1 cursor-pointer font-medium"
            >
              <RefreshCw className="h-3 w-3" />
              Retry Payment
            </button>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const order = row.original;
      const ebmReference = order.originalData?.ebmReference;

      const handleDownload = () => {
        if (ebmReference) {
          window.open(ebmReference, "_blank");
        }
      };

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-gray-100"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onView(order)} >
              <Eye className="h-4 w-4 mr-2" />
              View Order
            </DropdownMenuItem>
            {onEdit && (
              <DropdownMenuItem onClick={() => onEdit(order)}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit Order
              </DropdownMenuItem>
            )}
            {onEbmSales && (order.status === "DELIVERED" || order.paymentStatus === "COMPLETED" || order.paymentStatus === "VOUCHER_CREDIT") && (
              <DropdownMenuItem onClick={() => onEbmSales(order)}>
                <Receipt className="h-4 w-4 mr-2" />
                EBM Sales
              </DropdownMenuItem>
            )}
            {onReorder && (
              <DropdownMenuItem onClick={() => onReorder(order)}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Reorder
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onDownload(order)}>
              <Download className="h-4 w-4 mr-2" />
              Download Receipt
            </DropdownMenuItem>
            {onShare && (
              <DropdownMenuItem onClick={() => onShare(order)}>
                <Share2 className="h-4 w-4 mr-2" />
                Share Receipt
              </DropdownMenuItem>
            )}
            {onSharePaymentLink && (
              <DropdownMenuItem onClick={() => onSharePaymentLink(order)}>
                <Link2 className="h-4 w-4 mr-2" />
                Share Payment Link
              </DropdownMenuItem>
            )}
            {onRetryPayment && order.paymentStatus === "FAILED" && order.originalData?.paymentMethod !== "VOUCHER" && (
              <DropdownMenuItem onClick={() => onRetryPayment(order)}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry Payment
              </DropdownMenuItem>
            )}
            {ebmReference && (
              <DropdownMenuItem onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download Invoice
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  ];
};
