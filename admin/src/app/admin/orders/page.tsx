"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Card } from "@/components/ui/card";
import Pagination from "@/components/Admin/Pagination";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";

const ITEMS_PER_PAGE = 10;

export interface OrderItem {
  product: { title: string; finalPrice: number };
  quantity: number;
  dispatchedQuantity?: number;
}

export interface Order {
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

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/orders`,
        { credentials: "include" },
      );
      if (!res.ok)
        throw new Error((await res.json()).message || "Failed to load orders");
      const data = await res.json();
      setOrders(Array.isArray(data.data?.orders) ? data.data.orders : []);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Something went wrong");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    if (!search) return orders;
    const q = search.toLowerCase();
    return orders.filter(
      (o) =>
        o.user?.name.toLowerCase().includes(q) ||
        o.user?.email.toLowerCase().includes(q) ||
        o._id.toLowerCase().includes(q),
    );
  }, [orders, search]);

  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [currentPage, totalPages]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredOrders.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-6 rounded-2xl shadow-lg bg-white">
        <div className="flex flex-col md:flex-row md:justify-between mb-6 gap-4">
          <h1 className="text-2xl font-semibold text-gray-800">Orders</h1>
          <input
            type="text"
            placeholder="Search orders by user or ID..."
            className="w-full md:max-w-xs pl-3 pr-3 py-2 border rounded-xl focus:ring-2 focus:ring-black/20"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border">
          <table className="min-w-[900px] table-auto text-sm">
            <thead className="bg-gray-100 text-xs text-gray-600 uppercase">
              <tr>
                {[
                  "Order ID",
                  "User",
                  "Email",
                  "Items",
                  "Order Qty",
                  "Dispatched Qty",
                  "Total Amount",
                  "Payment Status",
                  "Order Status",
                  "Shipping Address",
                  "Created At",
                  "Updated At",
                  "Action",
                ].map((header) => (
                  <th key={header} className="px-4 py-3">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse border-t">
                    <td colSpan={13} className="px-4 py-4">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : paginatedOrders.length ? (
                paginatedOrders.map((order) =>
                  order.items.map((item, idx) => (
                    <tr
                      key={`${order._id}-${idx}`}
                      className="border-t hover:bg-gray-50"
                    >
                      {idx === 0 && (
                        <>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4 font-medium"
                          >
                            {order._id}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            {order.user.name}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            {order.user.email}
                          </td>
                        </>
                      )}
                      <td className="px-4 py-4">
                        {item.product?.title || "Unknown Product"}
                      </td>
                      <td className="px-4 py-4 font-medium">{item.quantity}</td>
                      <td className="px-4 py-4 font-medium">
                        {item.dispatchedQuantity ?? 0}
                      </td>
                      {idx === 0 && (
                        <>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            ₹{order.totalAmount.toLocaleString("en-IN")}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className={`px-4 py-4 font-medium ${order.paymentStatus === "completed" ? "text-green-600" : "text-yellow-600"}`}
                          >
                            {order.paymentStatus}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            {order.status}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            {`${order.shippingAddress?.addressLine1 || "N/A"}, ${order.shippingAddress?.addressLine2 || "N/A"}, ${order.shippingAddress?.city || ""}, ${order.shippingAddress?.state || ""} ${order.shippingAddress?.zip || ""}`}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            {new Date(order.createdAt).toLocaleString()}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            {new Date(order.updatedAt).toLocaleString()}
                          </td>
                          <td
                            rowSpan={order.items.length}
                            className="px-4 py-4"
                          >
                            <div className="flex gap-2">
                              <button
                                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                                onClick={() =>
                                  router.push(`/admin/orders/${order._id}`)
                                }
                              >
                                View
                              </button>
                              <button
                                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                                onClick={() =>
                                  router.push(
                                    `/admin/orders/${order._id}/dispatch`,
                                  )
                                }
                              >
                                Dispatch
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  )),
                )
              ) : (
                <tr>
                  <td colSpan={13} className="text-center py-6 text-gray-400">
                    No orders found {search && `for "${search}"`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </Card>
    </div>
  );
};

export default AdminOrdersPage;
