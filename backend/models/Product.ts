import mongoose, { Document, Schema, Types } from "mongoose";

// ------------------- BOM Item Interface -------------------
export interface IBOMItem {
  material: string;
  consumptionPerPiece: number;
  unit: "meter" | "piece";
  costPerUnit: number;
}

// ------------------- Costing Interface -------------------
export interface ICosting {
  fabricCost?: number;
  liningCost?: number;
  trimsCost?: number;
  embroideryOrPrintingCost?: number;

  laborCost?: number;
  packagingCost?: number;
  overheadCost?: number;

  totalCost?: number;
  profitMarginPercent?: number;
  sellingPrice?: number;
}

// ------------------- Variant Interface -------------------
export interface IVariant {
  sku: string;
  size?: string;
  stock?: number;
}

// ------------------- Publish Status Interface -------------------
// Interface
export interface IPublishStatus {
  status: "pending" | "submitted" | "published";
  reviewedBy?: string;
  reviewedAt?: Date;
}

// Schema
const publishSchema = new Schema<IPublishStatus>(
  {
    status: {
      type: String,
      enum: ["pending", "submitted", "published"],
      default: "pending",
    },
    reviewedBy: { type: String },
    reviewedAt: { type: Date },
  },
  { _id: false },
);

// ------------------- Main Product Interface -------------------
export interface IProduct extends Document {
  styleId: string;
  title: string;
  slug: string;
  description: string;
  articleType: Types.ObjectId;
  category: Types.ObjectId;
  color: Types.ObjectId;
  season: Types.ObjectId;
  gender: "Womens" | "Boys" | "Girls" | "Mens" | "Unisex";
  mrp?: number;
  price?: number;
  finalPrice?: number;
  variants: IVariant[];
  bom: IBOMItem[];
  costing?: ICosting;
  images: string[];
  videos: string[];
  publish: IPublishStatus;
  rating: number;
  numReviews: number;
  seller: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ------------------- Variant Schema -------------------
const variantSchema = new Schema<IVariant>(
  {
    sku: { type: String, required: true },
    size: {
      type: String,
      enum: [
        "XS",
        "S",
        "M",
        "L",
        "XL",
        "XXL",
        "28",
        "30",
        "32",
        "34",
        "36",
        "38",
        "40",
      ],
    },
    stock: { type: Number, default: 0 },
  },
  { _id: false },
);

// ------------------- BOM Schema -------------------
const bomSchema = new Schema<IBOMItem>(
  {
    material: { type: String, required: true }, // Could also be ObjectId ref to Material
    consumptionPerPiece: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ["meter", "piece"], required: true },
    costPerUnit: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

// ------------------- Costing Schema -------------------
const costingSchema = new Schema<ICosting>(
  {
    fabricCost: { type: Number, default: 0, min: 0 },
    liningCost: { type: Number, default: 0, min: 0 },
    trimsCost: { type: Number, default: 0, min: 0 },
    embroideryOrPrintingCost: { type: Number, default: 0, min: 0 },

    laborCost: { type: Number, default: 0, min: 0 },
    packagingCost: { type: Number, default: 0, min: 0 },
    overheadCost: { type: Number, default: 0, min: 0 },

    totalCost: { type: Number, default: 0, min: 0 },
    profitMarginPercent: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

// ------------------- Counter Schema for Style ID -------------------
interface ICounter extends Document {
  monthYear: string; // e.g., "2603"
  seq: number;
}

const counterSchema = new Schema<ICounter>({
  monthYear: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
});

export const Counter = mongoose.model<ICounter>("Counter", counterSchema);

// ------------------- Product Schema -------------------
const productSchema = new Schema<IProduct>(
  {
    styleId: { type: String, unique: true },
    title: { type: String, required: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, required: true },
    articleType: {
      type: Schema.Types.ObjectId,
      ref: "ArticleType",
      required: true,
    },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    color: { type: Schema.Types.ObjectId, ref: "Color", required: true },
    season: { type: Schema.Types.ObjectId, ref: "Season", required: true },
    gender: {
      type: String,
      required: true,
      enum: ["Womens", "Boys", "Girls", "Mens", "Unisex"],
    },
    mrp: { type: Number, min: 0 },
    price: { type: Number, min: 0 },
    finalPrice: {
      type: Number,
      min: 0,
      validate: {
        validator: function (this: any, value: number) {
          return this.price == null || value <= this.price;
        },
        message: "Final price cannot be greater than price",
      },
    },

    variants: { type: [variantSchema], default: [] },

    // ------------------- BOM -------------------
    bom: { type: [bomSchema], default: [] },

    // ------------------- Costing -------------------
    costing: { type: costingSchema, default: {} },

    images: {
      type: [{ type: String, required: true }],
      validate: {
        validator: (arr: string[]) => arr.length > 0,
        message: "At least one image is required",
      },
    },
    videos: { type: [String], default: [] },
    seller: { type: String, required: true },
    publish: { type: publishSchema, default: { status: "pending" } },
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// ------------------- Slug Auto-generation -------------------
productSchema.pre("validate", function (next) {
  if (this.title && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
  }
  next();
});

// ------------------- Auto-generate Style ID with Monthly Reset -------------------
productSchema.pre("save", async function (next) {
  if (!this.isNew || this.styleId) return next();

  const now = new Date();
  const year = now.getFullYear().toString().slice(-2); // YY
  const month = (now.getMonth() + 1).toString().padStart(2, "0"); // MM
  const monthYear = year + month;

  const counter = await Counter.findOneAndUpdate(
    { monthYear },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );

  const seqNumber = counter.seq.toString().padStart(4, "0");
  this.styleId = monthYear + seqNumber;

  next();
});

productSchema.pre("save", function (next) {
  // Only validate when publishing
  if (this.publish?.status === "published") {
    // ✅ BOM check
    if (!this.bom || this.bom.length === 0) {
      return next(new Error("Cannot publish product without BOM"));
    }

    // ✅ Costing check
    const costing = this.costing || {};

    if (
      costing.laborCost == null ||
      costing.packagingCost == null ||
      costing.overheadCost == null ||
      costing.profitMarginPercent == null
    ) {
      return next(new Error("Cannot publish product without complete costing"));
    }

    // Optional: ensure values are meaningful
    if (
      costing.laborCost <= 0 &&
      costing.packagingCost <= 0 &&
      costing.overheadCost <= 0
    ) {
      return next(
        new Error("Costing values must be greater than 0 before publishing"),
      );
    }
  }

  next();
});

// ------------------- Indexes -------------------
productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ styleId: 1 }, { unique: true });

// ------------------- Export Model -------------------
export default mongoose.model<IProduct>("Product", productSchema);
