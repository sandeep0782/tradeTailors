"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  File,
  Heart,
  Info,
  Loader2,
  ShoppingCart,
} from "lucide-react";
import Spinner from "@/lib/BookLoader";
import NoData from "@/lib/NoData";
import ReviewsSection from "@/components/Review";
import { ShareButton } from "@/components/Share";

import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store/store";
import toast from "react-hot-toast";

import {
  useAddToCartMutation,
  useAddToWishlistMutation,
  useGetProductBySlugQuery,
  useRemoveFromWishlistMutation,
} from "@/store/api";
import { addToCart } from "@/store/slices/cartSlice";
import {
  addToWishlistAction,
  removeFromWishlistAction,
} from "@/store/slices/wishlistSlice";
import { toggleLoginDialog } from "@/store/slices/userSlice";
import { DELIVERABLE_PINCODES } from "@/constant/DeliveryPincode";
import { BookDetails } from "@/types/type";

const ProductPage = () => {
  const { slug } = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.user.user);
  const wishlist = useSelector((state: RootState) => state.wishlist.items);
  const cartItems = useSelector((state: RootState) => state.cart.items);

  const [product, setProduct] = useState<BookDetails | null>(null);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [pinCode, setPinCode] = useState("");
  const [deliveryMessage, setDeliveryMessage] = useState<string | null>(null);
  const [isDeliverable, setIsDeliverable] = useState<boolean | null>(null);
  const [quantity, setQuantity] = useState<number>(100);
  const {
    data: apiResponse,
    isLoading,
    isError,
  } = useGetProductBySlugQuery(slug || "", { skip: !slug });
  const [addToCartMutation] = useAddToCartMutation();
  const [addToWishlistMutation] = useAddToWishlistMutation();
  const [removeFromWishlistMutation] = useRemoveFromWishlistMutation();

  const DELIVERABLE_PINCODES_SET = new Set(DELIVERABLE_PINCODES);

  useEffect(() => {
    if (apiResponse?.success && apiResponse.data) setProduct(apiResponse.data);
  }, [apiResponse]);

  useEffect(() => {
  if (product?.costing) {
    const costing = product.costing;

    console.log("✅ FULL COSTING:", costing);

    console.log("✅ TOTAL FIELDS:", Object.keys(costing).length);

    console.log("✅ FIELD CHECK:", {
      fabricCost: costing.fabricCost,
      liningCost: costing.liningCost,
      trimsCost: costing.trimsCost,
      embroideryOrPrintingCost: costing.embroideryOrPrintingCost,
      laborCost: costing.laborCost,
      packagingCost: costing.packagingCost,
      overheadCost: costing.overheadCost,
      profitMarginPercent: costing.profitMarginPercent,
    });
  }
}, [product]);
  const isInCart =
    product && cartItems.some((item) => item.product._id === product._id);
  const isWishlisted =
    product && wishlist.some((w) => w.products.includes(product._id));

  // const handleAddToCart = async () => {
  //   if (!user)
  //     return (
  //       dispatch(toggleLoginDialog()) &&
  //       toast("Please login to add to cart", { icon: "🔒" })
  //     );
  //   if (!product) return;

  //   setIsAddingToCart(true);
  //   try {
  //     const result = await addToCartMutation({
  //       productId: product._id,
  //       quantity: 1,
  //     }).unwrap();
  //     if (result.success && result.data) {
  //       dispatch(addToCart(result.data));
  //       toast.success(result.message || "Added to cart");
  //     } else throw new Error(result.message);
  //   } catch (err: any) {
  //     toast.error(err?.data?.message || "Something went wrong");
  //   } finally {
  //     setIsAddingToCart(false);
  //   }
  // };

  const handleAddToCart = async () => {
    if (!user) {
      dispatch(toggleLoginDialog());
      return toast("Please login to add to cart", { icon: "🔒" });
    }
    if (!product) return;

    if (quantity < 1) return toast.error("Quantity must be at least 1");

    setIsAddingToCart(true);
    try {
      const result = await addToCartMutation({
        productId: product._id,
        quantity,
      }).unwrap();

      if (result.success && result.data) {
        dispatch(addToCart(result.data));
        toast.success(result.message || "Added to cart");
      } else throw new Error(result.message);
    } catch (err: any) {
      toast.error(err?.data?.message || "Something went wrong");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleWishlistToggle = async () => {
    if (!user)
      return (
        dispatch(toggleLoginDialog()) &&
        toast("Please login to add to wishlist", { icon: "🔒" })
      );
    if (!product) return;

    try {
      if (isWishlisted) {
        const result = await removeFromWishlistMutation(product._id).unwrap();
        if (result.success) {
          dispatch(removeFromWishlistAction(product._id));
          toast.success(result.message || "Removed from wishlist");
        }
      } else {
        const result = await addToWishlistMutation(product._id).unwrap();
        if (result.success) {
          dispatch(addToWishlistAction(result.data));
          toast.success(result.message || "Added to wishlist");
        }
      }
    } catch (err: any) {
      toast.error(err?.data?.message || "Something went wrong");
    }
  };

  const handleCheckDelivery = () => {
    if (!pinCode || pinCode.trim().length !== 6) {
      setDeliveryMessage("Enter a valid 6-digit PIN code");
      setIsDeliverable(false);
      return;
    }
    if (DELIVERABLE_PINCODES_SET.has(pinCode.trim())) {
      setDeliveryMessage("Delivery available ✅");
      setIsDeliverable(true);
    } else {
      setDeliveryMessage("Delivery not available ❌");
      setIsDeliverable(false);
    }
  };

  const calculateDiscount = (price: number, finalPrice: number) =>
    price > finalPrice ? Math.round(((price - finalPrice) / price) * 100) : 0;

  const formatTotalRatings = (count: number) =>
    count >= 1e6
      ? (count / 1e6).toFixed(1) + "M"
      : count >= 1e3
        ? (count / 1e3).toFixed(1) + "k"
        : count.toString();

  if (isLoading) return <Spinner />;
  if (!product || isError)
    return (
      <div className="my-10 max-w-3xl mx-auto">
        <NoData
          imageUrl="/images/no-book.jpg"
          message="No products available"
          description="Try adjusting filters or check back later."
        />
      </div>
    );

  return (
    <div className="container mx-auto px-4 py-8 min-h-screen">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-muted-foreground">
        <Link href="/" className="text-blue-500 hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/products" className="text-blue-500 hover:underline">
          Products
        </Link>{" "}
        /{" "}
        {product.category && (
          <>
            <Link
              href={`/category/${product.category._id}`}
              className="text-blue-500 hover:underline"
            >
              {product.category.name}
            </Link>{" "}
            /{" "}
          </>
        )}
        <span>{product.description}</span>
      </nav>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Images */}
        <div className="w-full md:w-[58%] md:sticky md:top-4 self-start">
          <div className="grid grid-cols-2 gap-0">
            {product.images.map((img, i) => (
              <div
                key={i}
                className="relative w-full aspect-[4/5] overflow-hidden border bg-white"
              >
                <Image
                  src={img}
                  alt={`${product.title} ${i + 1}`}
                  fill
                  className="object-cover block"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Product Details */}
        <div className="w-full md:w-[42%] space-y-6">
          {/* Title & Rating */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold">{product.styleId}</h1>
              <ShareButton
                url={`${window.location.origin}/products/${product._id}`}
                title={`Check out this product: ${product.title}`}
                text={`I found a beautiful product on MYSMME: ${product.title}`}
              />
            </div>
            <p className="text-gray-500 text-xl">{product.description}</p>
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <span className="font-semibold">{product.rating.toFixed(1)}</span>
              <span>|</span>
              <span className="text-red-500">
                {formatTotalRatings(product.numReviews)}{" "}
                {product.numReviews === 1 ? "Rating" : "Ratings"}
              </span>
            </div>
          </div>
          {/* Pricing */}
          <div className="space-y-2 border-t border-gray-300 pt-2">
            <p className="text-2xl font-bold">Proposed MRP ₹ {product.price}</p>
            <p className="text-lg font-bold">
              Wholesale Price ₹ {product.price}
            </p>
            <p className="text-gray-500">
              Raw Material: ₹ {product.finalPrice}
            </p>
            {calculateDiscount(product.price, product.finalPrice) > 0 && (
              <p className="text-orange-600 font-semibold">
                ({calculateDiscount(product.price, product.finalPrice)}% off)
              </p>
            )}
            <p className="text-sm font-bold text-[rgb(3,166,133)]">
              Inclusive of all taxes
            </p>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <label htmlFor="quantity" className="font-semibold">
              Quantity in Sets:
            </label>

            {/* Info Button */}
            <div className="relative group"></div>
            <input
              id="quantity"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-20 border rounded-md px-2 py-1 text-center"
            />
          </div>

          <div className="relative inline-flex items-center gap-2 group">
            <span>Size and Ratio Details</span>

            <Info className="w-4 h-4 text-gray-500 cursor-pointer" />

            {/* Tooltip */}
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-56 text-xs text-white bg-black rounded-md px-2 py-1 opacity-0 group-hover:opacity-100 transition pointer-events-none z-10">
              Enter size-wise ratio (e.g., S-2, M-3, L-1).
            </div>
          </div>
          {/* Actions */}
          <div className="flex gap-4 flex-wrap">
            <Button
              className={`flex-[0.6] py-6 flex justify-center items-center ${isInCart ? "bg-green-600 hover:bg-green-700" : "bg-primary hover:bg-primary_hover"}`}
              onClick={() =>
                isInCart ? router.push("/checkout/cart") : handleAddToCart()
              }
              disabled={isAddingToCart}
            >
              {isAddingToCart ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={20} /> Adding to
                  Cart
                </>
              ) : isInCart ? (
                <>
                  <ShoppingCart className="mr-2" /> Go to Cart
                </>
              ) : (
                <>
                  <ShoppingCart className="mr-2" /> Buy Garment
                </>
              )}
            </Button>

            <button
              onClick={handleWishlistToggle}
              className={`flex-[0.4] py-2 border rounded-md flex items-center justify-center transition-colors ${isWishlisted ? "bg-red-500 text-white border-red-500" : "bg-white text-red-500 border-red-500"}`}
            >
              <Heart
                className={`h-4 w-4 mr-1 ${isWishlisted ? "fill-white text-white" : "text-red-500"}`}
              />
              <span className="hidden md:inline">
                {isWishlisted ? "Wishlisted" : "Add to Wishlist"}
              </span>
            </button>
          </div>
          {/* Costing Table & Details */}
          {product.costing && (
            <div className="overflow-x-auto">
              <h2 className="text-lg font-bold mb-2">Costing Details</h2>
              <table className="w-full text-sm border border-gray-200 rounded">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">
                      Component
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">
                      Amount (₹)
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {Object.entries(product.costing).map(
                    ([label, value], idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-3 py-1">{label}</td>
                        <td className="px-3 py-1">
                          {typeof value === "number"
                            ? `₹${value.toLocaleString("en-IN")}`
                            : value}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
          {/* Reviews */}
          <ReviewsSection product={product} user={user} />
        </div>
      </div>
    </div>
  );
};

export default ProductPage;
