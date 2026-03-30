import { Request, Response } from "express";
import Product from "../models/Product";
import { response } from "../utils/responseHandler";
import mongoose from "mongoose";

export const getAllBOMs = async (req: Request, res: Response) => {
  try {
    // Fetch all products that have a BOM
    const productsWithBOM = await Product.find({
      bom: { $exists: true, $ne: [] },
    }).select("styleId title bom");

    if (!productsWithBOM.length) {
      return response(res, 404, "No BOMs found");
    }

    return response(
      res,
      200,
      "All BOMs retrieved successfully",
      productsWithBOM,
    );
  } catch (error: any) {
    return response(res, 500, error.message || "Failed to fetch BOMs");
  }
};

// ================= GET BOM =================
export const getBOM = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id).select("styleId title bom");

    if (!product) return response(res, 404, "Product not found");

    // Always return product, even if BOM doesn't exist
    return response(res, 200, "Product retrieved successfully", product);
  } catch (error: any) {
    return response(res, 500, error.message || "Failed to fetch product");
  }
};

export const addOrUpdateBOM = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    console.log(id);

    // 1️⃣ Validate product ID
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return response(res, 400, "Product ID is required and must be valid");
    }

    // 2️⃣ Find product
    const product = await Product.findById(id);
    if (!product) return response(res, 404, "Product not found");

    // 3️⃣ Validate BOM items
    const { bomItems } = req.body;
    if (!bomItems || !Array.isArray(bomItems) || bomItems.length === 0) {
      return response(res, 400, "BOM items are required");
    }

    // 4️⃣ Save BOM
    product.bom = bomItems;
    await product.save();

    return response(res, 200, "BOM saved successfully", product.bom);
  } catch (error: any) {
    console.error(error);
    return response(res, 500, error.message || "Failed to save BOM");
  }
};

export const updateBOM = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // Product ID
    const { bom } = req.body; // Expect an array of BOM items

    if (!bom || !Array.isArray(bom))
      return response(res, 400, "BOM must be an array");

    // Find product
    const product = await Product.findById(id);
    if (!product) return response(res, 404, "Product not found");

    // 🚨 BLOCK if published
    if (product.publish?.status === "published") {
      return response(res, 400, "Cannot modify BOM after product is published");
    }
    // Update BOM
    product.bom = bom;
    await product.save();

    return response(res, 200, "BOM updated successfully", product.bom);
  } catch (error: any) {
    return response(res, 500, error.message || "Failed to update BOM");
  }
};
