import { Request, Response } from "express";
import mongoose from "mongoose";
import Order from "../models/ProductOrder";
import Dispatch from "../models/Dispatch";
import { response } from "../utils/responseHandler";

export const updateDispatchedQuantities = async (
  req: Request,
  res: Response,
) => {
  try {
    const { id: orderId } = req.params;
    const { items } = req.body;

    if (!items || !Array.isArray(items)) {
      return response(res, 400, "Invalid payload");
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return response(res, 400, "Invalid orderId");
    }

    // Fetch the order
    const order = await Order.findById(orderId);
    if (!order) return response(res, 404, "Order not found");

    // Maximum allowed quantity = 105%
    const maxMultiplier = 1.05;

    // Update dispatchedQuantity in order items
    order.items = order.items.map((item) => {
      const updated = items.find((i: any) => i._id === item._id.toString());
      if (updated) {
        const maxItemQty = item.quantity * maxMultiplier;
        item.dispatchedQuantity = Math.min(
          updated.dispatchedQuantity || 0,
          maxItemQty,
        );

        if (item.components && updated.components) {
          item.components = item.components.map((comp) => {
            const compUpdated = updated.components.find(
              (c: any) => c.name === comp.name,
            );
            if (compUpdated) {
              const maxCompQty = comp.quantity * maxMultiplier;
              comp.dispatchedQuantity = Math.min(
                compUpdated.dispatchedQuantity || 0,
                maxCompQty,
              );
            }
            return comp;
          });
        }
      }
      return item;
    });

    await order.save(); // ✅ save updated dispatchedQuantity in Order

    // Upsert Dispatch records to prevent duplicates
    for (const item of order.items) {
      if (item.components && item.components.length > 0) {
        for (const comp of item.components) {
          await Dispatch.updateOne(
            {
              orderId: order._id,
              itemId: item._id,
              "dispatchDetails.material": comp.name,
            },
            {
              $set: {
                "dispatchDetails.$.dispatchQuantity": comp.dispatchedQuantity,
                dispatchedAt: new Date(),
                "dispatchDetails.$.createdBy": req?.id || "System",
              },
            },
            { upsert: true },
          );
        }
      } else {
        // Item without components
        await Dispatch.updateOne(
          {
            orderId: order._id,
            itemId: item._id,
            "dispatchDetails.material": "Default Material",
          },
          {
            $set: {
              "dispatchDetails.$.dispatchQuantity": item.dispatchedQuantity,
              dispatchedAt: new Date(),
              "dispatchDetails.$.createdBy": req?.id || "System",
            },
          },
          { upsert: true },
        );
      }
    }

    return response(res, 200, "Dispatched quantities updated successfully", {
      order,
    });
  } catch (err: any) {
    console.error(err);
    return response(res, 500, err.message || "Server error");
  }
};
