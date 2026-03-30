"use client";

import React, { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";

interface VariantForm {
  sku: string;
  size?: string;
  standardSize?: string;
  stock?: number;
  price?: number;
  finalPrice?: number;
}

const InventoryUpdatePage = () => {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [variants, setVariants] = useState<VariantForm[]>([]);
  const [loading, setLoading] = useState(false);

  // ---------------- Fetch Product Variants ----------------
  const fetchProductVariants = async () => {
    if (!productId) return;
    setLoading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inventory/${productId}`,
        { credentials: "include" }
      );

      if (!res.ok) throw new Error(`Failed to fetch product: ${res.status}`);

      const result = await res.json();
      const product = result.data;

      setVariants(
        product.variants?.map((v: any) => ({
          sku: v.sku || "",
          size: v.size || "",
          standardSize: v.standardSize?.toString() || "",
          stock: v.stock ?? 0,
          price: v.price ?? 0,
          finalPrice: v.finalPrice ?? 0,
        })) || []
      );
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to load product variants");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductVariants();
  }, []);

  // ---------------- Handle Variant Change ----------------
  const handleVariantChange = (
    index: number,
    field: keyof VariantForm,
    value: string | number
  ) => {
    const updated = [...variants];
    if (typeof value === "number" && value < 0) value = 0; // prevent negative numbers
    updated[index] = { ...updated[index], [field]: value };
    setVariants(updated);
  };

  // ---------------- Submit Updated Inventory ----------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inventory/${productId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variants }),
          credentials: "include",
        }
      );

      const text = await res.text();

      let result;
      try {
        result = JSON.parse(text);
      } catch {
        console.error("Server did not return JSON:", text);
        throw new Error("Server did not return JSON");
      }

      if (!res.ok)
        throw new Error(result.message || "Failed to update inventory");

      toast.success("Inventory updated successfully!");
      router.push("/admin/product");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to update inventory");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <Card className="p-6 mb-6">
        <h1 className="text-2xl font-semibold">
          {loading ? "Loading..." : "Update Inventory"}
        </h1>
      </Card>

      <Card className="p-6">
        {variants.length === 0 && !loading ? (
          <p className="text-gray-500">No variants available to update.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {variants.map((variant, index) => (
              <div
                key={index}
                className="grid grid-cols-6 gap-2 items-end border-b py-2"
              >
                <div>
                  <label className="block mb-1 font-medium">SKU</label>
                  <input
                    type="text"
                    value={variant.sku}
                    readOnly
                    className="w-full border px-2 py-1 rounded bg-gray-100 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">Brand Size</label>
                  <input
                    type="text"
                    value={variant.size}
                    readOnly
                    className="w-full border px-2 py-1 rounded bg-gray-100 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">Standard Size</label>
                  <input
                    type="text"
                    value={variant.standardSize}
                    readOnly
                    className="w-full border px-2 py-1 rounded bg-gray-100 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">Stock</label>
                  <input
                    type="number"
                    value={variant.stock}
                    onChange={(e) =>
                      handleVariantChange(index, "stock", Number(e.target.value))
                    }
                    className="w-full border px-2 py-1 rounded"
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">Price</label>
                  <input
                    type="number"
                    value={variant.price}
                    onChange={(e) =>
                      handleVariantChange(index, "price", Number(e.target.value))
                    }
                    className="w-full border px-2 py-1 rounded"
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">Final Price</label>
                  <input
                    type="number"
                    value={variant.finalPrice}
                    onChange={(e) =>
                      handleVariantChange(
                        index,
                        "finalPrice",
                        Number(e.target.value)
                      )
                    }
                    className="w-full border px-2 py-1 rounded"
                  />
                </div>
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500"
            >
              {loading ? "Saving..." : "Update Inventory"}
            </button>
          </form>
        )}
      </Card>
    </div>
  );
};

export default InventoryUpdatePage;