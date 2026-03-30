"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";
import Pagination from "@/components/Admin/Pagination";
import Link from "next/link";
import { ProductDetails } from "@/types/types";

const ITEMS_PER_PAGE = 10;

const ProductPage = () => {
  const [products, setProducts] = useState<ProductDetails[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Fetch products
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

  // Delete product
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products/seller/${id}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to delete product");

      // Optimistically remove product
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success("Product deleted successfully");
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to delete product");
    }
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    if (!search) return products;
    const lowerSearch = search.toLowerCase();
    return products.filter((p) => {
      const title = p.title?.toLowerCase() || "";
      const styleId = p.styleId?.toLowerCase() || "";
      const category = p.category?.name?.toLowerCase() || "";
      const brand = p.brand?.name?.toLowerCase() || "";
      return (
        title.includes(lowerSearch) ||
        category.includes(lowerSearch) ||
        brand.includes(lowerSearch) ||
        styleId.includes(lowerSearch)
      );
    });
  }, [products, search]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [filteredProducts, totalPages, currentPage]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const formatCurrency = (value?: number) =>
    value != null ? `₹${value.toLocaleString("en-IN")}` : "-";

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <Card className="p-6 rounded-2xl shadow-lg bg-white">
        {/* Header + Search + Add */}
        <div className="flex flex-col md:flex-row md:justify-between mb-6 gap-4">
          <h1 className="text-2xl font-semibold text-gray-800">Bill of Material</h1>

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

          <Link
            href="/admin/product"
            className="flex items-center gap-2 px-4 py-2 border border-blue-600 text-blue-600 rounded-sm font-semibold hover:bg-blue-600 hover:text-white"
          >
            <Plus size={18} />
            View Product
          </Link>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border">
          <table className="min-w-[1200px] table-auto text-sm">
            <thead className="bg-gray-100 text-xs text-gray-600 uppercase">
              <tr>
                <th className="px-4 py-3">Style Id</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Article Type</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Color</th>
                <th className="px-4 py-3">Season</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">MRP</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Final Price</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse border-t">
                    <td colSpan={50} className="px-4 py-4">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : paginatedProducts.length ? (
                paginatedProducts.map((item) => (
                  <tr key={item._id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-4 font-medium">
                      {item.styleId || "-"}
                    </td>
                    <td className="px-4 py-4 w-[200px]font-medium">
                      {item.title || "-"}
                    </td>
                    <td className="px-4 py-4 font-medium">
                      {item.description || "-"}
                    </td>
                    <td className="px-4 py-4 font-medium">
                      {item.articleType?.name || "-"}
                    </td>
                    <td className="px-4 py-4 font-medium">
                      {item.category?.name || "-"}
                    </td>
                    <td className="px-4 py-4 text-gray-600">
                      {item.color?.name || "-"}
                    </td>
                    <td className="px-4 py-4 text-gray-600">
                      {item.season.name || "-"}
                    </td>
                    <td className="px-4 py-4 text-gray-600">
                      {item.gender || "-"}
                    </td>

                    <td className="px-4 py-4">{formatCurrency(item.mrp)}</td>
                    <td className="px-4 py-4">{formatCurrency(item.price)}</td>
                    <td className="px-4 py-4">
                      {formatCurrency(item.finalPrice)}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {item.variants
                        ?.map((variant) => variant.sku)
                        .join(", ") || "-"}
                    </td>
                    <td className="px-4 py-4 text-gray-600">
                      {item.variants
                        ?.map((variant) => variant.size)
                        .join(", ") || "-"}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {item.variants
                        ?.map((variant) => variant.stock)
                        .join(", ") || "-"}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {item.updatedAt
                        ? new Date(item.updatedAt).toLocaleString()
                        : "-"}
                    </td>
                    <td className="gap-2 px-4 py-4">
                      <Link
                        href={`/admin/bom/${item._id}`}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
                      >
                        BOM
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={50} className="text-center py-6 text-gray-400">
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
