import mongoose, { Document, Schema } from "mongoose";
import { IAddress } from "./Address";

/* ======================
   Interfaces
====================== */

export interface IOrderComponent {
  name: string;
  quantity: number;
  dispatchedQuantity: number;
}

export interface IOrderItem {
  _id: mongoose.Types.ObjectId; // <-- add _id explicitly
  product: mongoose.Types.ObjectId;
  quantity: number;
  dispatchedQuantity?: number; // <-- add this line
  components: IOrderComponent[];
}

export interface IOrder extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  items: IOrderItem[];
  totalAmount: number;
  shippingAddress: mongoose.Types.ObjectId | IAddress;
  paymentStatus: "pending" | "completed" | "failed";
  paymentMethod: string;
  paymentDetails: {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  status: "processing" | "shipped" | "delivered" | "cancelled";
  notes?: string;
}

/* ======================
   Schemas
====================== */

const orderComponentSchema = new Schema<IOrderComponent>(
  {
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    dispatchedQuantity: { type: Number, default: 0, min: 0 },
  },
  { _id: true }, // components do not need _id
);

// ⚠️ Do NOT disable _id here
const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true },
    dispatchedQuantity: { type: Number, default: 0, min: 0 },
    components: { type: [orderComponentSchema], default: [] },
  },
  { _id: true }, // <-- allow _id for items
);

const orderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema], // <-- now each item will have _id
    totalAmount: { type: Number, required: true },
    shippingAddress: { type: Schema.Types.ObjectId, ref: "Address" },
    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },
    paymentMethod: { type: String },
    paymentDetails: {
      razorpay_order_id: String,
      razorpay_payment_id: String,
      razorpay_signature: String,
    },
    status: {
      type: String,
      enum: ["processing", "shipped", "delivered", "cancelled"],
      default: "processing",
    },
    notes: { type: String },
  },
  { timestamps: true },
);

export default mongoose.model<IOrder>("Order", orderSchema);
