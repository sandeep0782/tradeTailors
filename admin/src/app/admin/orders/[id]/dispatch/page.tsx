"use client";

import React, { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { toast } from "react-hot-toast";

interface OrderItem {
  product: { title: string; finalPrice: number };
  quantity: number;
  dispatchedQuantity?: number;
}

interface Order {
  _id: string;
  user: { name: string; email: string };
  items: OrderItem[];
  totalAmount: number;
  status: string;
  paymentStatus: string;
  shippingAddress: {
    addressLine1: string;
    addressLine2: string;
    city?: string;
    state?: string;
    zip?: string;
  };
  createdAt: string;
  updatedAt: string;
}

const OrdersDropdownPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingOrder, setLoadingOrder] = useState(false);

  // Fetch all orders for dropdown
  useEffect(() => {
    setLoadingOrders(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/orders`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setOrders(data.data?.orders || []))
      .catch(err => {
        console.error(err);
        toast.error("Failed to load orders");
      })
      .finally(() => setLoadingOrders(false));
  }, []);

  // Fetch selected order details
  useEffect(() => {
    if (!selectedOrderId) return;
    setLoadingOrder(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/orders/${selectedOrderId}`, { credentials: "include" })
      .then(res => res.json())
      .then(data => setSelectedOrder(data.order))
      .catch(err => {
        console.error(err);
        toast.error("Failed to load order details");
      })
      .finally(() => setLoadingOrder(false));
  }, [selectedOrderId]);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-6 rounded-2xl shadow-lg bg-white mb-6">
        <h1 className="text-2xl font-semibold mb-4">Select Order</h1>

        {loadingOrders ? (
          <p>Loading orders...</p>
        ) : (
          <select
            className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-black/20"
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
          >
            <option value="">-- Select an Order --</option>
            {orders.map((order) => (
              <option key={order._id} value={order._id}>
                {order._id} ({order.user.name})
              </option>
            ))}
          </select>
        )}
      </Card>

      {loadingOrder && <p>Loading order details...</p>}

      {selectedOrder && (
        <Card className="p-6 rounded-2xl shadow-lg bg-white">
          <h2 className="text-xl font-semibold mb-2">Order #{selectedOrder._id}</h2>
          <p><strong>User:</strong> {selectedOrder.user.name} ({selectedOrder.user.email})</p>
          <p><strong>Payment:</strong> {selectedOrder.paymentStatus}</p>
          <p><strong>Status:</strong> {selectedOrder.status}</p>
          <p><strong>Total Amount:</strong> ₹{selectedOrder.totalAmount.toLocaleString("en-IN")}</p>
          <p><strong>Shipping:</strong> {`${selectedOrder.shippingAddress.addressLine1}, ${selectedOrder.shippingAddress.addressLine2}, ${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.state} ${selectedOrder.shippingAddress.zip}`}</p>

          <h3 className="text-lg font-semibold mt-4 mb-2">Items</h3>
          <table className="min-w-full table-auto text-sm border">
            <thead className="bg-gray-100 text-xs text-gray-600 uppercase">
              <tr>
                <th className="px-4 py-2 border">Product</th>
                <th className="px-4 py-2 border">Quantity</th>
                <th className="px-4 py-2 border">Dispatched Qty</th>
                <th className="px-4 py-2 border">Price</th>
              </tr>
            </thead>
            <tbody>
              {selectedOrder.items.map((item, idx) => (
                <tr key={idx} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2 border">{item.product.title}</td>
                  <td className="px-4 py-2 border">{item.quantity}</td>
                  <td className="px-4 py-2 border">{item.dispatchedQuantity ?? 0}</td>
                  <td className="px-4 py-2 border">₹{item.product.finalPrice.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

export default OrdersDropdownPage;