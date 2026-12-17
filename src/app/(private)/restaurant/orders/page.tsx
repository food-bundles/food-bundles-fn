/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useOrders } from "@/app/contexts/orderContext";
import { useAuth } from "@/app/contexts/auth-context";
import { canTeam } from "@/lib/team-permissions";
import { DataTable } from "@/components/data-table";
import { ordersColumns } from "./_components/orders-columns";
import {
  createCommonFilters,
  TableFilters,
} from "../../../../components/filters";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { useWebSocket } from "@/hooks/useOrderWebSocket";
import { useRouter } from "next/navigation";
import { orderService } from "@/app/services/orderService";
import { ViewOrderModal } from "./_components/view-order-modal";
import { ReorderDrawer } from "./_components/ReorderDrawer";
import CreateOrderModal from "./_components/CreateOrderModal";
import PaymentLinkModal from "@/components/payment-link-modal";
import { PaymentMethodProvider } from "@/app/contexts/paymentMethodContext";
import { EditOrderModal } from "./_components/edit-order-modal";
import { EbmSalesModal } from "./_components/EbmSalesModal";

export default function RestaurantOrdersPage() {
  const [searchValue, setSearchValue] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const { user } = useAuth();
  const { reorderOrder } = useOrders();

  const [formattedOrders, setFormattedOrders] = useState<any[]>([]);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [reorderDrawerOpen, setReorderDrawerOpen] = useState(false);
  const [selectedReorderOrder, setSelectedReorderOrder] = useState<any>(null);
  const [createOrderOpen, setCreateOrderOpen] = useState(false);
  const [paymentLinkOpen, setPaymentLinkOpen] = useState(false);
  const [paymentLinkOrder, setPaymentLinkOrder] = useState<any>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editOrder, setEditOrder] = useState<any>(null);
  const [ebmSalesModalOpen, setEbmSalesModalOpen] = useState(false);
  const [ebmSalesOrder, setEbmSalesOrder] = useState<any>(null);
  const router = useRouter();

  // WebSocket integration
  const { isConnected, orderUpdates, reconnect } = useWebSocket(
    user?.id || "", 
    user?.id || "" 
  );

  // Fetch orders with pagination
  const fetchOrders = async (page = pagination.page, limit = pagination.limit) => {
    try {
      setLoading(true);

      const params: any = {
        page,
        limit,
      };

      if (selectedStatus !== "all") params.status = selectedStatus;
      if (selectedDate) params.dateFrom = selectedDate.toISOString().split("T")[0];

      const response = await orderService.getMyOrders(params);

      if (response.success) {
        const formatted = response.data.map((order: any) => ({
          id: order.id,
          orderId: order.orderNumber,
          customerName: order.billingName || "Unknown Customer",
          orderedDate: new Date(order.createdAt).toLocaleDateString(),
          items: order.orderItems
            ?.map((item: any) => `${item.productName} (${item.quantity})`)
            .join(", ") || "No items",
          orderItems: order.orderItems || [],
          totalAmount: order.totalAmount || 0,
          deliveryAddress: order.billingAddress || "No address provided",
          status: order.status,
          paymentStatus: order.paymentStatus,
          phoneNumber: order.billingPhone,
          paymentMethod: order.paymentMethod,
          originalData: order,
        }));

        setFormattedOrders(formatted);
        setPagination({
          page: response.pagination?.page || 1,
          limit: response.pagination?.limit || 10,
          total: response.pagination?.total || 0,
          totalPages: response.pagination?.totalPages || 0,
        });
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchOrders(1, pagination.limit);
    }
  }, [selectedStatus, selectedDate, user?.id]);

  const handlePaginationChange = (page: number, limit: number) => {
    fetchOrders(page, limit);
  };

  // Handle real-time order updates from WebSocket
  useEffect(() => {
    if (orderUpdates.length > 0) {
      const latestUpdate = orderUpdates[orderUpdates.length - 1];
      toast.success(
        `Order ${latestUpdate.orderNumber} status: ${latestUpdate.status}`,
        {
          duration: 5000,
        }
      );

      // Refresh orders to get updated data
      fetchOrders();
    }
  }, [orderUpdates]);

  const mapBackendStatus = (status: string) => {
    const statusMap: Record<string, string> = {
      PENDING: "pending",
      CONFIRMED: "confirmed",
      PREPARING: "preparing",
      READY: "ready",
      SHIPPED: "ready",
      DELIVERED: "delivered",
      CANCELLED: "cancelled",
      REFUNDED: "refunded",
    };
    return statusMap[status] || "pending";
  };

  const filteredData = formattedOrders.filter((order) => {
    if (
      searchValue &&
      !order.orderId.toLowerCase().includes(searchValue.toLowerCase()) &&
      !order.customerName.toLowerCase().includes(searchValue.toLowerCase()) &&
      !order.items.toLowerCase().includes(searchValue.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const statusOptions = [
    { label: "All Status", value: "all" },
    { label: "Pending", value: "PENDING" },
    { label: "Confirmed", value: "CONFIRMED" },
    { label: "Preparing", value: "PREPARING" },
    { label: "Ready", value: "READY" },
    { label: "In Transit", value: "IN_TRANSIT" },
    { label: "Delivered", value: "DELIVERED" },
    { label: "Cancelled", value: "CANCELLED" },
    { label: "Refunded", value: "REFUNDED" },
  ];

  const filters = [
    createCommonFilters.search(
      searchValue,
      setSearchValue,
      "Search orders, items"
    ),
    createCommonFilters.status(
      selectedStatus,
      setSelectedStatus,
      statusOptions
    ),
    createCommonFilters.date(selectedDate, setSelectedDate, "Order Date"),
  ];

  const handleExport = () => {
    toast("Export functionality will be handled by backend");
  };


  const handleViewOrder = (order: any) => {
    setSelectedOrder(order);
    setViewModalOpen(true);
  };

  const handleDownload = (order: any) => {
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Please allow popups to download PDF');
        return;
      }
      
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${order.originalData?.billingName || order.customerName}-Order Invoice-${order.originalData?.orderNumber || order.orderId}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; padding: 20px; }
            .invoice { max-width: 700px; margin: 0 auto; border: 2px solid #22c55e; border-radius: 8px; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #22c55e; padding-bottom: 15px; }
            .logo { width: 50px; height: 50px; margin: 0 auto 10px; background: #22c55e; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 20px; }
            .header h1 { color: #22c55e; margin-bottom: 5px; }
            .info-section { margin: 20px 0; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px; }
            .info-item { background: #f8fafc; padding: 10px; border-radius: 5px; border-left: 3px solid #22c55e; }
            .info-label { font-size: 11px; color: #64748b; text-transform: uppercase; margin-bottom: 3px; }
            .info-value { font-weight: 600; color: #1f2937; }
            .items { margin: 20px 0; }
            .items table { width: 100%; border-collapse: collapse; }
            .items th, .items td { padding: 8px; border: 1px solid #e5e7eb; text-align: left; }
            .items th { background: #22c55e; color: white; }
            .total { background: #f0fdf4; font-weight: bold; color: #22c55e; text-align: right; padding: 15px; margin-top: 10px; border-radius: 5px; }
            .footer { text-align: center; margin-top: 20px; padding-top: 15px; border-top: 1px solid #e5e7eb; color: #64748b; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="invoice">
            <div class="header">
              <img src="https://res.cloudinary.com/dzxyelclu/image/upload/v1760111270/Food_bundle_logo_cfsnsw.png" alt="Logo" style="width: 50px; height: 50px; margin: 0 auto 10px; border-radius: 50%;">
              <h1>FoodBundles</h1>
              <p>Order Invoice</p>
            </div>
            <div class="info-section">
              <h3>Order Information</h3>
              <div class="info-grid">
                <div class="info-item">
                  <div class="info-label">Order Number</div>
                  <div class="info-value">${order.originalData?.orderNumber || order.orderId}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Order Date</div>
                  <div class="info-value">${order.originalData?.createdAt ? new Date(order.originalData.createdAt).toLocaleDateString() : order.orderedDate}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Restaurant</div>
                  <div class="info-value">${order.originalData?.restaurant?.name || 'N/A'}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Status</div>
                  <div class="info-value">${order.originalData?.status || order.status}</div>
                </div>
              </div>
              <div class="info-item">
                <div class="info-label">Customer</div>
                <div class="info-value">${order.originalData?.billingName || order.customerName} - ${order.originalData?.billingPhone || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Delivery Address</div>
                <div class="info-value">${order.originalData?.billingAddress || order.deliveryAddress}</div>
              </div>
            </div>
            <div class="items">
              <h3>Order Items</h3>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${order.originalData?.orderItems?.map((item: any) => `
                    <tr>
                      <td>${item.productName}</td>
                      <td>${item.quantity} ${item.unit}</td>
                      <td>${item.unitPrice.toLocaleString()} RWF</td>
                      <td>${item.subtotal.toLocaleString()} RWF</td>
                    </tr>
                  `).join('') || `
                    <tr>
                      <td colspan="3">${order.items}</td>
                      <td>${order.totalAmount} RWF</td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
            <div class="total">
              <strong>Total Amount: ${order.originalData?.totalAmount?.toLocaleString() || order.totalAmount} RWF</strong>
            </div>
            <div class="footer">
              <p>Thank you for your order!</p>
              <p>Generated on ${new Date().toLocaleString()}</p>
            </div>
          </div>
        </body>
        </html>
      `);
      
      printWindow.document.close();
      printWindow.focus();
      
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
      
      toast.success('PDF print dialog opened');
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const handleShare = async (order: any) => {
    const summary = `Order ${order.originalData?.orderNumber || order.orderId} — ${(
      order.originalData?.totalAmount || order.totalAmount
    ).toLocaleString()} Rwf. Items: ${order.items}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Order ${order.originalData?.orderNumber || order.orderId}`,
          text: summary,
        });
      } catch {
        // user cancelled the share sheet — no action needed
      }
    } else {
      navigator.clipboard.writeText(summary);
      toast.success("Order summary copied to clipboard");
    }
  };

  const handleSharePaymentLink = (order: any) => {
    setPaymentLinkOrder(order);
    setPaymentLinkOpen(true);
  };

  const handleReorder = (order: any) => {
    setSelectedReorderOrder(order);
    setReorderDrawerOpen(true);
  };

  const handleEditOrder = (order: any) => {
    setEditOrder(order);
    setEditModalOpen(true);
  };

  const handleEbmSales = (order: any) => {
    setEbmSalesOrder(order);
    setEbmSalesModalOpen(true);
  };

  const handleRetryPayment = async (order: any) => {
    try {
      setReorderingId(order.id);
      const result = await orderService.sendPaymentLink(order.id);
      
      if (result.success) {
        if (result.data?.requiresRedirect && result.data?.redirectUrl) {
          toast.success("Payment link generated. Opening in new tab...");
          window.open(result.data.redirectUrl, "_blank");
        } else {
          toast.success(result.message || "Payment link sent successfully");
        }
        fetchOrders();
      } else {
        toast.error(result.message || "Failed to send payment link");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to send payment link");
    } finally {
      setReorderingId(null);
    }
  };

  const handleReconnectWebSocket = () => {
    reconnect();
    toast.info("Attempting to reconnect WebSocket...");
  };

  return (
    <div className="min-h-screen w-full bg-gray-50">
      <main className="container mx-auto px-2 py-2">
        <div className="bg-white rounded shadow-sm p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-[16px] font-medium text-gray-900">
                Orders Management
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {canTeam(user, "orders.place") && (
                <button
                  onClick={() => setCreateOrderOpen(true)}
                  className="px-4 text-[13px] bg-green-600 text-white hover:bg-green-700 cursor-pointer rounded"
                >
                  Create Order
                </button>
              )}
              <button
                onClick={handleExport}
                className="border-2 px-4 text-[13px] bg-green-700 border-green-500 text-white hover:bg-green-800 cursor-pointer rounded"
              >
                Export
              </button>
            </div>
          </div>

          <DataTable
            columns={ordersColumns(
              handleViewOrder,
              handleDownload,
              canTeam(user, "orders.place") ? handleReorder : undefined,
              {
                onShare: handleShare,
                onSharePaymentLink: canTeam(user, "orders.place") ? handleSharePaymentLink : undefined,
                onRetryPayment: canTeam(user, "orders.place") ? handleRetryPayment : undefined,
                onEdit: canTeam(user, "orders.place") ? handleEditOrder : undefined,
              onEbmSales: handleEbmSales,
              }
            )}
            data={filteredData}
            title=""
            description={`Total: ${pagination.total} orders`}
            showExport={false}
            onExport={handleExport}
            customFilters={<TableFilters filters={filters} />}
            showSearch={false}
            showColumnVisibility={true}
            showPagination={true}
            pagination={pagination}
            onPaginationChange={handlePaginationChange}
            isLoading={loading}
            showRowSelection={true}
          />
        </div>
      </main>

      {/* View Order Modal */}
      <ViewOrderModal
        open={viewModalOpen}
        onOpenChange={setViewModalOpen}
        order={selectedOrder}
      />

      {/* Reorder Drawer */}
      <ReorderDrawer
        isOpen={reorderDrawerOpen}
        onClose={() => setReorderDrawerOpen(false)}
        order={selectedReorderOrder}
      />

      {/* Create Order Modal */}
      <PaymentMethodProvider>
        <CreateOrderModal
          open={createOrderOpen}
          onOpenChange={setCreateOrderOpen}
          onSuccess={() => fetchOrders()}
        />
      </PaymentMethodProvider>

      {/* Share Payment Link Modal */}
      <PaymentLinkModal
        open={paymentLinkOpen}
        onOpenChange={setPaymentLinkOpen}
        orderId={paymentLinkOrder?.id || null}
        orderNumber={paymentLinkOrder?.originalData?.orderNumber || paymentLinkOrder?.orderId}
        paymentStatus={paymentLinkOrder?.paymentStatus}
      />

      {/* Edit Order Modal */}
      <EditOrderModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        order={editOrder}
        onSaved={fetchOrders}
      />

      {/* EBM Sales Modal */}
      {ebmSalesOrder && (
        <EbmSalesModal
          open={ebmSalesModalOpen}
          onOpenChange={(open) => { if (!open) { setEbmSalesModalOpen(false); setEbmSalesOrder(null); } }}
          orderId={ebmSalesOrder.id}
          orderNumber={ebmSalesOrder.originalData?.orderNumber || ebmSalesOrder.orderId}
          paymentMethod={ebmSalesOrder.originalData?.paymentMethod || ebmSalesOrder.paymentMethod}
        />
      )}
    </div>
  );
}
