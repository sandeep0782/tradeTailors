"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Plus, Search } from "lucide-react";
import { toast } from "react-hot-toast";
import Pagination from "@/components/Admin/Pagination";
import Link from "next/link";
import Spinner from "@/lib/Spinner";

const ITEMS_PER_PAGE = 10;

interface Product {
  _id: string;
  title?: string;
  articleType?: { name: string };
  price?: number;
  finalPrice?: number;
  updatedAt?: string;
  styleId?: string;
  costing?: {
    totalCost?: number;
    sellingPrice?: number;
    profitMarginPercent?: number;
  };
}

const Page = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // ✅ Fetch API
  const fetchCosting = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/costing`,
        { credentials: "include" },
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to load costing data");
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
    fetchCosting();
  }, [fetchCosting]);

  // ✅ Filter (title + article type)
  const filteredProducts = useMemo(() => {
    if (!search) return products;

    const lowerSearch = search.toLowerCase();

    return products.filter((p) => {
      const title = p.title?.toLowerCase() || "";
      const type = p.articleType?.name?.toLowerCase() || "";
      const styleId = p.styleId?.toLowerCase() || "";

      return (
        title.includes(lowerSearch) ||
        type.includes(lowerSearch) ||
        styleId.includes(lowerSearch)
      );
    });
  }, [products, search]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  // ✅ Fix page overflow after filtering
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [filteredProducts, totalPages, currentPage]);

  // ✅ Pagination
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  // ✅ Currency formatter
  const formatCurrency = (value?: number) =>
    value != null ? `₹${value.toLocaleString("en-IN")}` : "-";

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-6 rounded-2xl shadow-lg bg-white">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between mb-6 gap-4">
          <h1 className="text-2xl font-semibold text-gray-800">
            Cost Management
          </h1>

          {/* Search */}
          <div className="relative w-full md:max-w-xs">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Search styles..."
              className="w-full pl-10 pr-10 py-2 border rounded-xl focus:ring-2 focus:ring-black/20"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Add */}
          <Link
            href="/admin/listing"
            className="flex items-center gap-2 px-4 py-2 border border-blue-600 text-blue-600 rounded-sm font-semibold hover:bg-blue-600 hover:text-white"
          >
            <Plus size={18} />
            Add Listing
          </Link>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border">
          <table className="min-w-[800px] w-full text-sm">
            <thead className="bg-gray-100 text-xs text-gray-600 uppercase">
              <tr>
                <th className="px-4 py-3">Style Id</th>
                <th className="px-4 py-3">Style Name</th>
                <th className="px-4 py-3">Article Type</th>
                <th className="px-4 py-3">MRP</th>
                <th className="px-4 py-3">Selling Price</th>
                <th className="px-4 py-3">Total Cost</th>
                <th className="px-4 py-3">Profit %</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse border-t">
                    <td colSpan={8} className="px-4 py-4">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : paginatedProducts.length ? (
                paginatedProducts.map((item) => (
                  <tr key={item._id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-4 text-gray-800 font-mono">
                      {item.styleId || "-"}
                    </td>

                    <td className="px-4 py-4 font-medium">
                      {item.title || "-"}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {item.articleType?.name || "-"}
                    </td>

                    <td className="px-4 py-4">{formatCurrency(item.price)}</td>

                    <td className="px-4 py-4">
                      {formatCurrency(
                        item.finalPrice ?? item.costing?.sellingPrice,
                      )}
                    </td>

                    <td className="px-4 py-4">
                      {formatCurrency(item.costing?.totalCost)}
                    </td>

                    <td className="px-4 py-4">
                      {item.costing?.profitMarginPercent != null
                        ? `${item.costing.profitMarginPercent.toFixed(2)}%`
                        : "-"}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {item.updatedAt
                        ? new Date(item.updatedAt).toLocaleString()
                        : "-"}
                    </td>

                    <td>
                      <Link
                        href={`/admin/costing/${item._id}`}
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm"
                      >
                        Update
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-6 text-gray-400">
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

export default Page;
