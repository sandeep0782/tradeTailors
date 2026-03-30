"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Search } from "lucide-react";
import { toast } from "react-hot-toast";
import Pagination from "@/components/Admin/Pagination";
import { ProductDetails } from "@/types/types";
import { useRouter } from "next/navigation";

const ITEMS_PER_PAGE = 10;

interface InventoryRow {
  id: string;
  styleId: string;
  title: string;
  sku: string;
  brandSize: string;
  standardSize: string;
  stock: number | string;
}

const ProductPage = () => {
  const [products, setProducts] = useState<ProductDetails[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
        {
          credentials: "include",
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to load products");
      }
      const data = await res.json();
      setProducts(data.data || []);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Something went wrong");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const inventoryRows: InventoryRow[] = useMemo(() => {
    const rows: InventoryRow[] = [];
    products.forEach((product) => {
      product.variants?.forEach((variant) => {
        rows.push({
          id: product._id,
          styleId: product.styleId || "-",
          title: product.title || "-",
          sku: variant.sku || "-",
          brandSize: variant.size || "-",
          standardSize: variant.standardSize || variant.size || "-",
          stock: variant.stock != null ? variant.stock : "-",
        });
      });
    });
    return rows;
  }, [products]);

  const filteredRows = useMemo(() => {
    if (!search) return inventoryRows;
    const lower = search.toLowerCase();
    return inventoryRows.filter(
      (r) =>
        r.styleId.toLowerCase().includes(lower) ||
        r.title.toLowerCase().includes(lower) ||
        r.sku.toLowerCase().includes(lower),
    );
  }, [inventoryRows, search]);

  const totalPages = Math.ceil(filteredRows.length / ITEMS_PER_PAGE);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, currentPage]);

  const handleUpdateInventory = (id: string, sku: string) => {
    router.push(`/admin/inventory/${id}`);

    // API call for inventory update can be added here
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-6 rounded-2xl shadow-lg bg-white">
        {/* Header + Search */}
        <div className="flex flex-col md:flex-row md:justify-between mb-6 gap-4">
          <h1 className="text-2xl font-semibold text-gray-800">Inventory</h1>
          <div className="relative w-full md:max-w-xs">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Search products..."
              className="w-full pl-10 pr-10 py-2 border rounded-xl focus:ring-2 focus:ring-black/20"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                &times;
              </button>
            )}
          </div>
          <div></div>
        </div>

        {/* Inventory Table */}
        <div className="overflow-x-auto rounded-xl border">
          <table className="min-w-full table-auto text-sm">
            <thead className="bg-gray-100 text-xs text-gray-600 uppercase">
              <tr>
                <th className="px-4 py-3">Style Id</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Brand Size</th>
                <th className="px-4 py-3">STD Size</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse border-t">
                    <td colSpan={7} className="px-4 py-4">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : paginatedRows.length ? (
                paginatedRows.map((row) => (
                  <tr
                    key={`${row.id}-${row.sku}`}
                    className="border-t hover:bg-gray-50"
                  >
                    <td className="px-4 py-4 font-medium">{row.styleId}</td>
                    <td className="px-4 py-4 font-medium">{row.title}</td>
                    <td className="px-4 py-4 text-gray-600">{row.sku}</td>
                    <td className="px-4 py-4 text-gray-600">{row.brandSize}</td>
                    <td className="px-4 py-4 text-gray-600">
                      {row.standardSize}
                    </td>
                    <td className="px-4 py-4 text-gray-600">{row.stock}</td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() => handleUpdateInventory(row.id, row.sku)}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
                      >
                        Update Inventory
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-gray-400">
                    No results found {search && `for "${search}"`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </Card>
    </div>
  );
};

export default ProductPage;
