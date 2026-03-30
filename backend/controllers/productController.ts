import { Request, Response } from "express";
import Product, { Counter, IProduct, IVariant } from "../models/Product";
import { response } from "../utils/responseHandler";
import { uploadFileToCloudinary } from "../config/cloudnaryConfig";

export const createProduct = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      slug,
      price,
      category,
      condition,
      mrp,
      finalPrice,
      articleType,
      shippingCharge,
      season,
      gender,
      color,
      variants: variantsString, // <-- expect JSON string from frontend
    } = req.body;

    const images = req.files as Express.Multer.File[];
    const loggedInUser = req.id;

    if (!images || images.length === 0) {
      return response(res, 400, "No images provided");
    }

    // ✅ Upload images to Cloudinary
    const uploadPromises = images.map((file) =>
      uploadFileToCloudinary(file as any),
    );
    const uploadedImages = await Promise.all(uploadPromises);
    const imageUrls = uploadedImages.map((image) => image.secure_url);

    // ✅ Parse variants JSON
    let variants: IVariant[] = [];
    if (variantsString) {
      try {
        variants = JSON.parse(variantsString);
      } catch (err) {
        console.error(err);
        return response(res, 400, "Invalid variants format");
      }
    }

    // ✅ Create Product including variants
    const product = new Product({
      title,
      description,
      slug,
      mrp: Number(mrp),
      price: Number(price),
      finalPrice: Number(finalPrice),
      images: imageUrls,
      category,
      condition,
      seller: loggedInUser,
      articleType,
      shippingCharge,
      season,
      gender,
      color,
      variants, // <- key addition
    });

    await product.save();
    return response(res, 201, "Product created successfully", product);
  } catch (error) {
    console.error(error);
    return response(res, 500, "Error creating product");
  }
};
export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const products = await Product.find()
      .sort({ createdAt: -1 })
      .populate("seller", "name email")
      .populate("color", "name slug")
      .populate("category", "name slug")
      .populate("season", "name slug")
      .populate("articleType", "name slug");

    response(res, 200, "Products fetched successfully", products);
  } catch (error) {
    response(res, 500, "Error fetching products");
  }
};

export const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("articleType", "name slug")
      .populate("category", "name slug")
      .populate("season", "name slug")
      .populate("color", "name slug")
      .populate({
        path: "seller",
        select: "name email profilePicture phoneNumber addresses",
        populate: {
          path: "addresses",
          model: "Address",
        },
      });

    if (!product) {
      return response(res, 404, "Product not found");
    }

    return response(res, 200, "Product fetched successfully", product);
  } catch (error) {
    console.error(error);
    return response(res, 500, "Error fetching product");
  }
};

export const getProductBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const product = await Product.findOne({ slug })
      .populate("articleType")
      .populate("category")
      .populate("season")
      .populate("color")
      .populate("seller");

    if (!product) {
      return response(res, 404, "Product not found");
    }

    return response(res, 200, "Product fetched successfully", product);
  } catch (error) {
    console.error("Error fetching product by slug:", error);
    return response(res, 500, "Internal server error");
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.productId);
    if (!product) {
      return response(res, 404, "Product not found");
    }
    response(res, 200, "Product deleted successfully");
  } catch (error) {
    response(res, 500, "Error deleting product");
  }
};

export const getProductsBySeller = async (req: Request, res: Response) => {
  try {
    const sellerId = req.params.sellerId;

    if (!sellerId) {
      return response(res, 400, "Seller ID is required");
    }

    const products = await Product.find({ seller: sellerId })
      .sort({ createdAt: -1 })
      .populate("seller", "name email profilePicture phoneNumber");

    if (products.length === 0) {
      return response(res, 202, "No products found for this seller");
    }

    return response(res, 200, "Products fetched successfully", products);
  } catch (error) {
    console.error(error);
    return response(res, 500, "Error fetching products");
  }
};

import mongoose from "mongoose";

export const updateStyleId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { productId } = req.params;
    if (!productId) {
      res.status(400).json({ message: "Product ID is required" });
      return;
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    // Generate new Style ID using Counter logic
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2); // YY
    const month = (now.getMonth() + 1).toString().padStart(2, "0"); // MM
    const monthYear = year + month;

    const counter = await Counter.findOneAndUpdate(
      { monthYear },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );

    const seqNumber = counter.seq.toString().padStart(4, "0"); // 0001
    product.styleId = monthYear + seqNumber;
    product.gender = "Mens";
    product.articleType = new mongoose.Types.ObjectId(
      "6965f03af02633fe9c99c7d0",
    );
    product.images = ["http://localhost:3000/products/sandeep-kumar-jangra"];

    await product.save();

    res.status(200).json({ styleId: product.styleId });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Failed to update Style ID" });
  }
};

export const editProduct = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    if (!productId) return response(res, 400, "Product ID is required");

    const product = await Product.findById(productId);
    if (!product) return response(res, 404, "Product not found");


    // Destructure fields from request body
    const {
      title,
      description,
      mrp,
      price,
      finalPrice,
      category,
      articleType,
      season,
      gender,
      color,
      variants: variantsString, // JSON string from frontend
    } = req.body;

    // Update text fields if provided
    if (title) product.title = title;
    if (description) product.description = description;
    if (mrp !== undefined) product.mrp = Number(mrp);
    if (price !== undefined) product.price = Number(price);
    if (finalPrice !== undefined) product.finalPrice = Number(finalPrice);
    if (category) product.category = category;
    if (articleType) product.articleType = articleType;
    if (season) product.season = season;
    if (gender) product.gender = gender;
    if (color) product.color = color;

    // Handle new image uploads
    const images = req.files as Express.Multer.File[];
    if (images && images.length > 0) {
      const uploadPromises = images.map((file) =>
        uploadFileToCloudinary(file as any),
      );
      const uploadedImages = await Promise.all(uploadPromises);
      const imageUrls = uploadedImages.map((img) => img.secure_url);
      product.images = imageUrls; // Replace existing images
    }

    // Handle variants update
    if (variantsString) {
      try {
        const variants: IVariant[] = JSON.parse(variantsString);
        product.variants = variants;
      } catch (err) {
        console.error(err);
        return response(res, 400, "Invalid variants format");
      }
    }

    await product.save();
    return response(res, 200, "Product updated successfully", product);
  } catch (error) {
    console.error(error);
    return response(res, 500, "Error updating product");
  }
};

// controllers/productController.ts

export const togglePublish = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) return response(res, 404, "Product not found");

    // Toggle status
    product.publish = product.publish || { status: "pending" };

    product.publish.status =
      product.publish.status === "published" ? "pending" : "published";

    product.publish.reviewedAt = new Date();

    await product.save();

    return response(res, 200, "Publish status updated", product);
  } catch (error: any) {
    return response(res, 500, error.message);
  }
};
