// controllers/inventoryController.ts
import { Request, Response, NextFunction } from "express";
import Product, { IProduct } from "../models/Product";

// ---------------- UPDATE INVENTORY ----------------
export const updateInventory = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params; // product ID
    const { variants } = req.body;

    if (!variants || !Array.isArray(variants) || variants.length === 0) {
      res
        .status(400)
        .json({ success: false, message: "Variants are required" });
      return;
    }

    // Update the product's variants
    const product = await Product.findByIdAndUpdate(
      id,
      { variants },
      { new: true },
    );

    if (!product) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Inventory updated successfully",
      data: product,
    });
  } catch (err) {
    console.error("Inventory update error:", err);
    next(err);
  }
};

// ---------------- GET PRODUCT VARIANTS ----------------
export const getProductVariants = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id).lean();

    if (!product) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    console.error("Fetch product variants error:", err);
    next(err);
  }
};

// ---------------- GET ALL PRODUCTS (OPTIONAL) ----------------
export const getAllProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: products });
  } catch (err) {
    console.error("Fetch all products error:", err);
    next(err);
  }
};
