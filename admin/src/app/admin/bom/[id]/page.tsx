"use client";

import React, { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";

interface IBOMItem {
  material: "fabricCost" | "liningCost" | "trimCost" | "embroideryOrPrintingCost";
  consumptionPerPiece: number;
  unit: "meter" | "piece";
  costPerUnit: number;
}

interface ProductBOM {
  _id: string;
  styleId: string;
  title: string;
  bom?: IBOMItem[];
}

const BOMDetailPage: React.FC = () => {
  const params = useParams();
  const { id } = params as { id: string };
  const [product, setProduct] = useState<ProductBOM | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const units: IBOMItem["unit"][] = ["meter", "piece"];
  const types: IBOMItem["material"][] = ["fabricCost", "liningCost", "trimCost", "embroideryOrPrintingCost"];

  // Fetch BOM
  useEffect(() => {
    const fetchBOM = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const API_URL = process.env.NEXT_PUBLIC_API_URL;
        if (!API_URL) throw new Error("API URL not defined");

        const res = await fetch(`${API_URL}/api/bom/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to fetch product");

        setProduct({
          ...data.data,
          bom: data.data.bom || [],
        });
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || "Failed to load product");
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    fetchBOM();
  }, [id]);

  // Handle input changes
  const handleChange = (index: number, field: keyof IBOMItem, value: any) => {
    if (!product || !product.bom) return;
    const updatedBOM = [...product.bom];
    updatedBOM[index] = { ...updatedBOM[index], [field]: value };
    setProduct({ ...product, bom: updatedBOM });
  };

  // Add new BOM item
  const handleAddItem = () => {
    if (!product) return;

    const newItem: IBOMItem = {
      material: types[0], // default to first type
      consumptionPerPiece: 0,
      unit: "piece",
      costPerUnit: 0,
    };

    setProduct({ ...product, bom: [...(product.bom || []), newItem] });
  };

  // Save BOM
  const handleSave = async () => {
    if (!product) return;

    // Optional: filter out invalid items just in case
    const validBOM = product.bom?.filter((item) => item.material) || [];

    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL;
      if (!API_URL) throw new Error("API URL not defined");

      const res = await fetch(`${API_URL}/api/bom/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bom: validBOM }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update BOM");

      toast.success("BOM updated successfully");
      router.push("/admin/bom");
    } catch (err: any) {
      toast.error(err.message || "Failed to update BOM");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p className="p-4 text-gray-500">Loading...</p>;
  if (!product) return <p className="p-4 text-gray-500">No BOM found</p>;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-4 mb-6">
        <h1 className="text-2xl font-semibold">{product.title} - BOM</h1>
        <p className="text-gray-600">Style ID: {product.styleId}</p>
      </Card>

      <Card className="p-4 mb-4">
        <button
          onClick={handleAddItem}
          className="mb-4 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Add BOM Item
        </button>

        <div className="overflow-x-auto">
          <table className="w-full table-auto text-sm border-collapse">
            <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-2">Material</th>
                <th className="px-4 py-2">Consumption per Piece</th>
                <th className="px-4 py-2">Unit</th>
                <th className="px-4 py-2">Cost per Unit</th>
              </tr>
            </thead>
            <tbody>
              {product.bom && product.bom.length > 0 ? (
                product.bom.map((item, idx) => (
                  <tr key={idx} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-2">
                      <select
                        value={item.material}
                        onChange={(e) => handleChange(idx, "material", e.target.value)}
                        className="border p-1 w-full"
                      >
                        {types.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        value={item.consumptionPerPiece}
                        onChange={(e) =>
                          handleChange(
                            idx,
                            "consumptionPerPiece",
                            e.target.value === "" ? 0 : Number(e.target.value)
                          )
                        }
                        className="border p-1 w-full"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={item.unit}
                        onChange={(e) => handleChange(idx, "unit", e.target.value)}
                        className="border p-1 w-full"
                      >
                        {units.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        value={item.costPerUnit}
                        onChange={(e) =>
                          handleChange(
                            idx,
                            "costPerUnit",
                            e.target.value === "" ? 0 : Number(e.target.value)
                          )
                        }
                        className="border p-1 w-full"
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-4 text-center text-gray-500">
                    No BOM items found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <button
        onClick={handleSave}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Save BOM
      </button>
    </div>
  );
};

export default BOMDetailPage;