"use client";
import React, { useEffect, useState } from "react";
import Banner from "../components/Banner";
import ShopByCategory from "./Homepage/ShopByCategory";
import SeoContent from "../components/SeoContent";
import NewBooks from "./Homepage/NewBooks";
import Link from "next/link";
import { useDispatch } from "react-redux";
import { clearCart } from "@/store/slices/cartSlice";
import { toast } from "react-hot-toast"; // if using react-hot-toast

const HomePage = () => {
  const dispatch = useDispatch();
  const [selectedAddress, setSelectedAddress] = useState(null);

  // useEffect(() => {
  //   dispatch(clearCart()); // clear Redux cart
  //   setSelectedAddress(null); // reset local address state
  //   toast.success("Order has been reset."); // show notification
  //   localStorage.removeItem("persist:root"); // optional: clear redux-persist
  // }, [dispatch]);

  return (
    <main>
      {/* Banner Section */}
      <Banner />

      {/* Shop By Category Section */}
      <ShopByCategory />

      {/* Newly Added Product */}
      <NewBooks />

      <div className="flex items-center">
        <Link
          href="/products"
          className="inline-flex mt-10 mb-10 mx-auto items-center justify-center bg-primary hover:bg-primary_hover text-white px-8 py-4 rounded-xl text-sm transition"
        >
          Explore All Products
        </Link>
      </div>

      {/* SEO content */}
      <SeoContent />
    </main>
  );
};

export default HomePage;
