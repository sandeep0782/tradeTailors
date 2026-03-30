import mongoose, { Schema, Document, Types } from "mongoose";

// ------------------- Dispatch Detail per BOM Item -------------------
interface IDispatchDetail {
  material: string;
  dispatchQuantity: number;
  unit: "meter" | "piece";
}

// ------------------- Dispatch Document -------------------
interface IDispatch extends Document {
  orderId: Types.ObjectId;
  itemId: Types.ObjectId;
  dispatchedAt: Date;
  dispatchDetails: IDispatchDetail[];
  courierName?: string;
  lrNumber?: string;
  createdBy?: string;
}

const dispatchDetailSchema = new Schema<IDispatchDetail>(
  {
    material: { type: String, required: true },
    dispatchQuantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ["meter", "piece"], required: true },
  },
  { _id: false },
);

const dispatchSchema = new Schema<IDispatch>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    itemId: { type: Schema.Types.ObjectId, required: true },
    dispatchedAt: { type: Date, default: Date.now },
    dispatchDetails: { type: [dispatchDetailSchema], required: true },
    courierName: { type: String },
    lrNumber: { type: String },
    createdBy: { type: String },
  },
  { timestamps: true },
);

export default mongoose.model<IDispatch>("Dispatch", dispatchSchema);
