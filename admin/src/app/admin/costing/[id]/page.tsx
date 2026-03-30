"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { toast } from "react-hot-toast";
import Spinner from "@/lib/Spinner";

interface CostingForm {
  fabricCost: number;
  liningCost: number;
  trimsCost: number;
  embroideryOrPrintingCost: number;
  laborCost: number;
  packagingCost: number;
  overheadCost: number;
  profitMarginPercent: number;
}

const Page = () => {
  const { id } = useParams();
  const router = useRouter();

  const [form, setForm] = useState<CostingForm>({
    fabricCost: 0,
    liningCost: 0,
    trimsCost: 0,
    embroideryOrPrintingCost: 0,
    laborCost: 0,
    packagingCost: 0,
    overheadCost: 0,
    profitMarginPercent: 0,
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // ✅ Fetch existing product costing
  // const fetchProduct = async () => {
  //   setLoading(true);
  //   try {
  //     const res = await fetch(
  //       `${process.env.NEXT_PUBLIC_API_URL}/api/products/${id}`,
  //       { credentials: "include" },
  //     );

  //     const data = await res.json();

  //     if (!res.ok) {
  //       throw new Error(data.message || "Failed to fetch product");
  //     }

  //     const costing = data.data?.costing || {};

  //     setForm({
  //       fabricCost: costing.fabricCost || 0,
  //       liningCost: costing.liningCost || 0,
  //       trimsCost: costing.trimsCost || 0,
  //       embroideryOrPrintingCost: costing.embroideryOrPrintingCost || 0,
  //       laborCost: costing.laborCost || 0,
  //       packagingCost: costing.packagingCost || 0,
  //       overheadCost: costing.overheadCost || 0,
  //       profitMarginPercent: costing.profitMarginPercent || 0,
  //     });
  //   } catch (err: any) {
  //     toast.error(err.message);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products/${id}`,
        { credentials: "include" },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to fetch product");
      }

      const product = data.data;

      const bom = Array.isArray(product?.bom) ? product.bom : [];

      let fabricCost = 0;
      let liningCost = 0;
      let trimsCost = 0;
      let embroideryOrPrintingCost = 0;

      bom.forEach((item: any) => {
        const total = (item.consumptionPerPiece || 0) * (item.costPerUnit || 0);

        const material = (item.material || "").toLowerCase();

        if (material.includes("fabric")) {
          fabricCost += total;
        } else if (material.includes("lining")) {
          liningCost += total;
        } else if (material.includes("trim")) {
          trimsCost += total;
        } else if (
          material.includes("print") ||
          material.includes("embroidery")
        ) {
          embroideryOrPrintingCost += total;
        }
      });

      const costing = product?.costing || {};

      setForm({
        fabricCost,
        liningCost,
        trimsCost,
        embroideryOrPrintingCost,
        laborCost: costing.laborCost || 0,
        packagingCost: costing.packagingCost || 0,
        overheadCost: costing.overheadCost || 0,
        profitMarginPercent: costing.profitMarginPercent || 0,
      });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) fetchProduct();
  }, [id]);

  // ✅ Handle input
  const handleChange = (key: keyof CostingForm, value: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: Number(value) || 0,
    }));
  };

  // ✅ Calculations (live preview)
  const totalCost =
    form.fabricCost +
    form.liningCost +
    form.trimsCost +
    form.embroideryOrPrintingCost +
    form.laborCost +
    form.packagingCost +
    form.overheadCost;

  const sellingPrice = totalCost + (totalCost * form.profitMarginPercent) / 100;

  // ✅ Submit
  const handleSubmit = async () => {
    setSaving(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/costing/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(form),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Update failed");
      }

      toast.success("Costing updated successfully");

      router.push("/admin/costing");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex justify-center">
        <Spinner />
      </div>
    );
  }

  const readOnlyFields = [
    "fabricCost",
    "liningCost",
    "trimsCost",
    "embroideryOrPrintingCost",
  ];
console.log("🚀 SENDING COSTING:", form);
  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-6 max-w-3xl mx-auto">
        <h1 className="text-xl font-semibold mb-6">Update Costing</h1>

        {/* Form Grid */}
        <div className="grid grid-cols-2 gap-4">
          {Object.entries(form).map(([key, value]) => (
            <div key={key}>
              <label className="text-sm text-gray-600 capitalize">{key}</label>
              <input
                type="number"
                value={value}
                onChange={(e) =>
                  handleChange(key as keyof CostingForm, e.target.value)
                }
                disabled={readOnlyFields.includes(key)}
                className={`w-full border rounded-lg px-3 py-2 mt-1 
  ${
    readOnlyFields.includes(key)
      ? "bg-gray-100 cursor-not-allowed text-gray-500"
      : "bg-white"
  }`}
              />
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 p-4 bg-gray-100 rounded-lg">
          <p>
            <strong>Total Cost:</strong> ₹{totalCost.toLocaleString("en-IN")}
          </p>
          <p>
            <strong>Selling Price:</strong> ₹
            {sellingPrice.toLocaleString("en-IN")}
          </p>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="mt-6 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
        >
          {saving ? "Updating..." : "Update Costing"}
        </button>
      </Card>
    </div>
  );
};

export default Page;
