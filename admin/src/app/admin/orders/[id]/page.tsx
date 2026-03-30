"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface IOrderComponent {
  name: string;
  quantity: number;
  dispatchedQuantity: number;
}

interface IOrderItem {
  _id: string;
  product: { title: string } | null;
  quantity: number;
  dispatchedQuantity: number;
  components: IOrderComponent[];
}

interface IOrder {
  _id: string;
  items: IOrderItem[];
}

const OrderPage = () => {
  const { id: orderId } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<IOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!orderId) return;

    const fetchOrder = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/orders/${orderId}`,
          { credentials: "include" },
        );
        if (!res.ok) throw new Error("Failed to fetch order");

        const result = await res.json();
        if (result.success && result.data) {
          setOrder(result.data);
        } else {
          throw new Error(result.message || "No order data found");
        }
      } catch (err: any) {
        setError(err.message || "Failed to fetch order");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  if (loading) return <div>Loading order...</div>;
  if (error) return <div className="text-red-500">{error}</div>;
  if (!order?.items || order.items.length === 0)
    return <div>No items found.</div>;

  // Update item dispatched quantity
const handleItemDispatchedChange = (itemIdx: number, value: string) => {
  let val = value === "" ? 0 : parseFloat(value);
  const item = order!.items[itemIdx];

  // Prevent dispatching more than remaining quantity
  if (val > item.quantity) val = item.quantity;
  if (val < 0) val = 0;

  const updatedItems = [...order!.items];
  updatedItems[itemIdx].dispatchedQuantity = val;
  setOrder({ ...order!, items: updatedItems });
};

const handleComponentDispatchedChange = (
  itemIdx: number,
  compIdx: number,
  value: string
) => {
  let val = value === "" ? 0 : parseFloat(value);
  const comp = order!.items[itemIdx].components[compIdx];

  if (val > comp.quantity) val = comp.quantity;
  if (val < 0) val = 0;

  const updatedItems = [...order!.items];
  updatedItems[itemIdx].components[compIdx].dispatchedQuantity = val;
  setOrder({ ...order!, items: updatedItems });
};
  // Save dispatched quantities
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSaving(true);

    try {
      const payload = {
        items: order.items.map((item) => ({
          _id: item._id,
          dispatchedQuantity: item.dispatchedQuantity || 0,
          components: item.components.map((comp) => ({
            name: comp.name,
            dispatchedQuantity: comp.dispatchedQuantity || 0,
          })),
        })),
      };

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/dispatch/${orderId}/update-dispatch`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!res.ok) throw new Error("Failed to update dispatched quantities");

      toast.success("Dispatched quantities updated successfully!");

      // Redirect to order page after short delay
      setTimeout(() => {
        router.push(`/admin/orders`);
      }, 1000);
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="p-6 rounded-2xl shadow-lg bg-white">
        <h1 className="text-2xl font-semibold text-gray-800 mb-4">
          Order #{order._id}
        </h1>

        <form onSubmit={handleSave}>
          <table className="min-w-full border border-gray-300 text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 border">Product / Component</th>
                <th className="px-4 py-2 border">Quantity</th>
                <th className="px-4 py-2 border">Dispatched</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, itemIdx) => (
                <React.Fragment key={item._id}>
                  {/* Item row */}
                  <tr className="hover:bg-gray-50 bg-gray-50 font-medium">
                    <td className="px-4 py-2">{item.product?.title || "-"}</td>
                    <td className="px-4 py-2">{item.quantity}</td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        min={0}
                        max={item.quantity}
                        step="any"
                        value={item.dispatchedQuantity || 0}
                        onChange={(e) =>
                          handleItemDispatchedChange(itemIdx, e.target.value)
                        }
                        className="border rounded px-2 py-1 w-20"
                      />
                    </td>
                  </tr>

                  {/* Component rows */}
                  {item.components.map((comp, compIdx) => (
                    <tr
                      key={`${item._id}-${compIdx}`}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-2">↳ {comp.name}</td>
                      <td className="px-4 py-2">{comp.quantity}</td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          max={comp.quantity}
                          step="any"
                          value={comp.dispatchedQuantity || 0}
                          onChange={(e) =>
                            handleComponentDispatchedChange(
                              itemIdx,
                              compIdx,
                              e.target.value,
                            )
                          }
                          className="border rounded px-2 py-1 w-20"
                        />
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>

          <div className="mt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              {saving ? "Saving..." : "Save / Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderPage;
