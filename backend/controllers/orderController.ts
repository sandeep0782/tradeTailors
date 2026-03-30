import { Request, Response } from "express";
import Order, { IOrderComponent, IOrderItem } from "../models/ProductOrder";
import Cart from "../models/cartItems";
import Razorpay from "razorpay";
import dotenv from "dotenv";
import { response } from "../utils/responseHandler";
import crypto from "crypto";

dotenv.config();
import mongoose from "mongoose";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID as string,
  key_secret: process.env.RAZORPAY_KEY_SECRET as string,
});


// ---------------------- CREATE / UPDATE ORDER ----------------------
export const createOrUpdateOrder = async (req: Request, res: Response) => {
  try {
    const userId = req?.id;
    const { orderId, shippingAddress, paymentMethod, paymentDetails } = req.body;

    // 1️⃣ Fetch cart with populated products
    const cart = await Cart.findOne({ user: userId }).populate("items.product");
    if (!cart || cart.items.length === 0) return response(res, 400, "Cart is empty");

    // 2️⃣ Map cart items to order items including components
    const orderItems: IOrderItem[] = [];
    let totalItemsAmount = 0;

    for (const cartItem of cart.items) {
      const product: any = cartItem.product;
      if (!product) continue;

      // Map BOM to components
      const components: IOrderComponent[] = (product.bom || []).map((bomItem: any) => ({
        name: bomItem.material,
        quantity: (bomItem.consumptionPerPiece ?? 0) * cartItem.quantity,
        dispatchedQuantity: 0,
      }));

      // Total price for this product
      totalItemsAmount += (product.finalPrice ?? 0) * cartItem.quantity;

      // Push with manually generated _id for TypeScript
      orderItems.push({
        _id: new mongoose.Types.ObjectId(), // ensures TypeScript IOrderItem is satisfied
        product: product._id,
        quantity: cartItem.quantity,
        components,
      });
    }

    // 3️⃣ Shipping charges
    const shippingCharges = cart.items.map((item: any) => {
      const charge = item.product?.shippingCharge;
      if (!charge) return 0;
      if (typeof charge === "string") return charge.toLowerCase() === "free" ? 0 : Number(charge) || 0;
      if (typeof charge === "number") return charge;
      return 0;
    });
    const maxShippingCharge = Math.max(0, ...shippingCharges);
    const totalAmount = totalItemsAmount + maxShippingCharge;

    // 4️⃣ Create or update order
    let order = orderId ? await Order.findById(orderId) : null;

    if (order) {
      order.items = orderItems;
      order.shippingAddress = shippingAddress || order.shippingAddress;
      order.paymentMethod = paymentMethod || order.paymentMethod;
      order.totalAmount = totalAmount;

      if (paymentDetails) {
        order.paymentDetails = paymentDetails;
        order.paymentStatus = "completed";
        order.status = "processing";
      }
    } else {
      order = new Order({
        user: userId,
        items: orderItems,
        totalAmount,
        shippingAddress,
        paymentMethod,
        paymentDetails,
        paymentStatus: paymentDetails ? "completed" : "pending",
      });
    }

    await order.save();

    // 5️⃣ Clear cart if payment is done
    if (paymentDetails) {
      await Cart.findOneAndUpdate({ user: userId }, { $set: { items: [] } });
    }

    response(res, 201, "Order created/updated successfully", order);
  } catch (error) {
    console.error("Error in createOrUpdateOrder:", error);
    response(res, 500, "Error creating/updating order");
  }
};

// ---------------------- GET ORDER BY ID ----------------------
export const getOrderById = async (req: Request, res: Response) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email")
      .populate("shippingAddress")
      .populate({
        path: "items.product",
        model: "Product",
      })
      .lean(); // use lean so we can safely map objects

    if (!order) return response(res, 404, "Order not found");

    // Ensure each order item has _id
    const itemsWithId = order.items.map((item: any) => ({
      _id: item._id || new mongoose.Types.ObjectId(),
      ...item,
    }));

    response(res, 200, "Order fetched successfully", { ...order, items: itemsWithId });
  } catch (error) {
    console.error("Error fetching order:", error);
    response(res, 500, "Error fetching order");
  }
};
export const createPaymentWithRazorpay = async (
  req: Request,
  res: Response,
) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    if (!order) {
      return response(res, 404, "Order not found");
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.totalAmount * 100),
      currency: "INR",
      receipt: order._id.toString(),
    });
    response(res, 200, "Razorpay order created", { order: razorpayOrder });
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    response(res, 500, "Error creating Razorpay order");
  }
};

export const handleRazorpayWebhook = async (req: Request, res: Response) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET as string;

  const shasum = crypto.createHmac("sha256", secret);
  shasum.update(JSON.stringify(req.body));
  const digest = shasum.digest("hex");

  if (digest === req.headers["x-razorpay-signature"]) {
    const paymentId = req.body.payload.payment.entity.id;
    const orderId = req.body.payload.payment.entity.order_id;

    await Order.findOneAndUpdate(
      { "paymentDetails.razorpay_order_id": orderId },
      {
        paymentStatus: "completed",
        status: "processing",
        "paymentDetails.razorpay_payment_id": paymentId,
      },
    );

    response(res, 200, "Webhook processed successfully");
  } else {
    response(res, 400, "Invalid signature");
  }
};

export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("user", "name email")
      .populate("items.product", "title bom variants")
      .populate("shippingAddress");

    response(res, 200, "Orders fetched successfully", orders);
  } catch (error) {
    console.error(error);
    response(res, 500, "Failed to fetch orders");
  }
};
