import { Request, Response } from "express";
import Product from "../models/Product";
import { response } from "../utils/responseHandler";
import { tryCatch } from "bullmq";

export const getAllCosting = async (req: Request, res: Response) => {
  try {
    const allCosting = await Product.find({})
      .select("styleId title price finalPrice costing articleType updatedAt")
      .populate("articleType", "name"); // 🔥 THIS IS THE KEY FIX

    if (!allCosting || !allCosting.length) {
      return response(res, 404, "No costing data found");
    }

    return response(res, 200, "All costing retrieved successfully", allCosting);
  } catch (error: any) {
    return response(res, 500, error.message || "Failed to fetch costing");
  }
};

export const updateCosting = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      fabricCost,
      liningCost,
      trimsCost,
      embroideryOrPrintingCost,
      laborCost,
      packagingCost,
      overheadCost,
      profitMarginPercent,
    } = req.body;
    // Calculate total cost
    console.log(req.body)
    const totalCost =
      (fabricCost || 0) +
      (liningCost || 0) +
      (trimsCost || 0) +
      (embroideryOrPrintingCost || 0) +
      (laborCost || 0) +
      (packagingCost || 0) +
      (overheadCost || 0);

    // Calculate selling price based on profit margin
    const sellingPrice = profitMarginPercent
      ? totalCost + (totalCost * profitMarginPercent) / 100
      : totalCost;

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      {
        costing: {
          fabricCost,
          liningCost,
          trimsCost,
          embroideryOrPrintingCost,
          laborCost,
          packagingCost,
          overheadCost,
          totalCost,
          profitMarginPercent,
          sellingPrice,
        },
        finalPrice: sellingPrice, // optional: sync finalPrice with sellingPrice
      },
      { new: true, runValidators: true },
    );

    if (!updatedProduct) {
      return response(res, 404, "Product not found");
    }

    return response(res, 200, "Costing updated successfully", updatedProduct);
  } catch (error: any) {
    console.error("Full error object:", error);

    // For Mongoose validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors)
        .map((err: any) => err.message)
        .join(", ");
      return response(res, 400, messages);
    }

    // For custom thrown errors
    if (error.message) {
      return response(res, 500, error.message);
    }

    // Fallback for unexpected errors
    return response(res, 500, "Failed to update costing");
  }
};
