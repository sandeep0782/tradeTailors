"use client";

import React, { useEffect, useState, ChangeEvent } from "react";
import { Card } from "@/components/ui/card";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";

interface SelectOption {
  _id: string;
  name: string;
}

interface VariantForm {
  sku: string;
  size?: string;
  standardSize?: string;
  stock?: number;
  price?: number;
  finalPrice?: number;
}

interface ProductForm {
  title: string;
  description: string;
  brand: string;
  category: string;
  articleType: string;
  color: string;
  season: string;
  gender: string;
  mrp?: number;
  price?: number;
  finalPrice?: number;
  images: File[];
  variants: VariantForm[];
}

// ------------------- Size Lists -------------------
const BRAND_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const STANDARD_SIZES = ["28", "30", "32", "34", "36", "38", "40", "42"];

const initialFormState: ProductForm = {
  title: "",
  description: "",
  brand: "",
  category: "",
  articleType: "",
  color: "",
  season: "",
  gender: "",
  mrp: 0,
  price: 0,
  finalPrice: 0,
  images: [],
  variants: [
    {
      sku: "",
      size: "",
      standardSize: "",
      stock: 0,
      price: 0,
      finalPrice: 0,
    },
  ],
};

const EditProductPage = () => {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [form, setForm] = useState<ProductForm>(initialFormState);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [articleTypes, setArticleTypes] = useState<SelectOption[]>([]);
  const [colors, setColors] = useState<SelectOption[]>([]);
  const [seasons, setSeasons] = useState<SelectOption[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [publishStatus, setPublishStatus] = useState<string>("draft");
  /* ================= FETCH OPTIONS ================= */
  const fetchOptions = async () => {
    try {
      const urls = [
        `${process.env.NEXT_PUBLIC_API_URL}/api/categories`,
        `${process.env.NEXT_PUBLIC_API_URL}/api/brands`,
        `${process.env.NEXT_PUBLIC_API_URL}/api/season`,
        `${process.env.NEXT_PUBLIC_API_URL}/api/colors`,
        `${process.env.NEXT_PUBLIC_API_URL}/api/articleTypes`,
      ];

      const responses = await Promise.all(
        urls.map((url) => fetch(url, { credentials: "include" })),
      );

      const dataArray = await Promise.all(
        responses.map(async (res) => {
          if (!res.ok) {
            const text = await res.text();
            throw new Error(`Failed to fetch ${res.url}: ${text}`);
          }
          return res.json();
        }),
      );

      const [catData, brandData, seasonData, colorData, articleData] =
        dataArray;

      setCategories(catData.data || []);
      setBrands(brandData.data || []);
      setSeasons(seasonData.data || []);
      setColors(colorData.data || []);
      setArticleTypes(articleData.data || []);
    } catch (err: any) {
      console.error("Error fetching select options:", err);
      toast.error(err.message || "Failed to load select options");
    }
  };

  /* ================= FETCH PRODUCT ================= */
  const fetchProduct = async () => {
    if (!productId) return;
    setLoading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products/${productId}`,
        { credentials: "include" },
      );

      const result = await res.json(); // result = { success, message, data }

      if (!res.ok) throw new Error(result.message || "Failed to fetch product");

      const product = result.data; // <-- Use nested data object
      setPublishStatus(product.publish?.status || "draft");
      setForm({
        ...initialFormState,
        title: product.title || "",
        description: product.description || "",
        brand: product.brand?._id || "",
        category: product.category?._id || "",
        articleType: product.articleType?._id || "",
        color: product.color?._id || "",
        season: product.season?._id || "",
        gender: product.gender || "",
        mrp: product.mrp ?? 0,
        price: product.price ?? 0,
        finalPrice: product.finalPrice ?? 0,
        images: [],
        variants:
          product.variants?.map((v: any) => ({
            sku: v.sku || "",
            brandSize: v.brandSize || "",
            standardSize: v.standardSize?.toString() || "",
            stock: v.stock ?? 0,
            price: v.price ?? 0,
            finalPrice: v.finalPrice ?? 0,
          })) || [],
      });

      setExistingImages(product.images || []);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to load product");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
    fetchProduct();
  }, []);

  /* ================= HANDLE INPUT ================= */
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const filesArray = Array.from(e.target.files);
    setForm((prev) => ({ ...prev, images: filesArray }));

    const previews = filesArray.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);
  };

  // Variant input handler
  const handleVariantChange = (
    index: number,
    field: keyof VariantForm,
    value: string | number,
  ) => {
    const updatedVariants = [...form.variants];
    updatedVariants[index] = { ...updatedVariants[index], [field]: value };
    setForm((prev) => ({ ...prev, variants: updatedVariants }));
  };

  const addVariant = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          sku: "",
          brandSize: "",
          standardSize: "",
          stock: 0,
          price: 0,
          finalPrice: 0,
        },
      ],
    }));
  };

  const removeVariant = (index: number) => {
    const updated = form.variants.filter((_, i) => i !== index);
    setForm((prev) => ({ ...prev, variants: updated }));
  };

  // Cleanup previews
  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (publishStatus === "published") {
      toast.error("Published products cannot be edited");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();

      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("brand", form.brand);
      formData.append("category", form.category);
      formData.append("articleType", form.articleType);
      formData.append("color", form.color);
      formData.append("season", form.season);
      formData.append("gender", form.gender);
      formData.append("mrp", (form.mrp ?? 0).toString());
      formData.append("price", (form.price ?? 0).toString());
      formData.append("finalPrice", (form.finalPrice ?? 0).toString());

      form.images.forEach((file: File) => {
        formData.append("images", file);
      });

      // Append variants as JSON string
      formData.append("variants", JSON.stringify(form.variants));

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products/product/${productId}`,
        {
          method: "PATCH",
          body: formData,
          credentials: "include",
        },
      );

      const result = await res.json();

      if (!res.ok)
        throw new Error(result.message || "Failed to update product");

      toast.success("Product updated successfully!");
      router.push("/admin/product");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to update product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <Card className="p-6 mb-6">
        <h1 className="text-2xl font-semibold">
          {loading ? "Loading..." : "Edit Product"}
        </h1>
      </Card>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title & Gender */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block mb-1 font-medium">Title</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block mb-1 font-medium">Gender</label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className="w-full border px-3 py-2 rounded"
              >
                <option value="Unisex">Unisex</option>
                <option value="Mens">Mens</option>
                <option value="Womens">Womens</option>
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block mb-1 font-medium">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              rows={4}
              required
            />
          </div>

          {/* Dropdowns */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block mb-1 font-medium">Brand</label>
              <select
                name="brand"
                value={form.brand}
                onChange={handleChange}
                className="w-full border px-3 py-2 rounded"
              >
                <option value="">Select Brand</option>
                {brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-1 font-medium">Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full border px-3 py-2 rounded"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-1 font-medium">Article Type</label>
              <select
                name="articleType"
                value={form.articleType}
                onChange={handleChange}
                className="w-full border px-3 py-2 rounded"
              >
                <option value="">Select Article Type</option>
                {articleTypes.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-1 font-medium">Color</label>
              <select
                name="color"
                value={form.color}
                onChange={handleChange}
                className="w-full border px-3 py-2 rounded"
              >
                <option value="">Select Color</option>
                {colors.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-1 font-medium">Season</label>
              <select
                name="season"
                value={form.season}
                onChange={handleChange}
                className="w-full border px-3 py-2 rounded"
              >
                <option value="">Select Season</option>
                {seasons.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 font-medium">MRP</label>
              <input
                type="number"
                name="mrp"
                value={form.mrp}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block mb-1 font-medium">Price</label>
              <input
                type="number"
                name="price"
                value={form.price}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block mb-1 font-medium">Final Price</label>
              <input
                type="number"
                name="finalPrice"
                value={form.finalPrice}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Variants</h2>
            {form.variants.map((variant, index) => (
              <div key={index} className="grid grid-cols-6 gap-2 items-end">
                <div>
                  <label className="block mb-1 font-medium">SKU</label>
                  <input
                    type="text"
                    value={variant.sku}
                    onChange={(e) =>
                      handleVariantChange(index, "sku", e.target.value)
                    }
                    className="w-full border px-2 py-1 rounded"
                  />
                </div>

                <div>
                  <label className="block mb-1 font-medium">Brand Size</label>
                  <select
                    value={variant.size}
                    onChange={(e) =>
                      handleVariantChange(index, "size", e.target.value)
                    }
                    className="w-full border px-2 py-1 rounded"
                  >
                    <option value="">Select</option>
                    {BRAND_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-medium">
                    Standard Size
                  </label>
                  <select
                    value={variant.standardSize}
                    onChange={(e) =>
                      handleVariantChange(index, "standardSize", e.target.value)
                    }
                    className="w-full border px-2 py-1 rounded"
                  >
                    <option value="">Select</option>
                    {STANDARD_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-medium">Stock</label>
                  <input
                    type="number"
                    value={variant.stock}
                    onChange={(e) =>
                      handleVariantChange(
                        index,
                        "stock",
                        Number(e.target.value),
                      )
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
                      handleVariantChange(
                        index,
                        "price",
                        Number(e.target.value),
                      )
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
                        Number(e.target.value),
                      )
                    }
                    className="w-full border px-2 py-1 rounded"
                  />
                </div>

                <div className="col-span-6 text-right">
                  <button
                    type="button"
                    onClick={() => removeVariant(index)}
                    className="text-red-600 hover:underline"
                  >
                    Remove Variant
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addVariant}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-500"
            >
              Add Variant
            </button>
          </div>

          {/* Images */}
          <div>
            <label className="block mb-1 font-medium">Images</label>
            <input type="file" multiple onChange={handleFileChange} />
            <div className="flex gap-2 mt-2 flex-wrap">
              {existingImages.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  className="w-20 h-20 object-cover rounded border"
                />
              ))}
              {imagePreviews.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  className="w-20 h-20 object-cover rounded border"
                />
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500"
          >
            {loading ? "Saving..." : "Update Product"}
          </button>
        </form>
      </Card>
    </div>
  );
};

export default EditProductPage;
