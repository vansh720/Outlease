import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const itemSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: "User" },
    itemName: { type: String, required: true },
    brand: { type: String, required: true },
    model: { type: String, required: true },
    // Cover photo. `images` holds every photo; older items only have `image`.
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    year: { type: Number, required: true },
    category: { type: String, required: true },
    pricePerMonth: { type: Number, required: true, min: 1 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    location: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    locationName: { type: String, required: true },
    description: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

itemSchema.index({ location: "2dsphere" });
itemSchema.index({ isAvailable: 1, createdAt: -1 });
itemSchema.index({ owner: 1, createdAt: -1 });

// The collection is "items", the same one the old Items model used
const Item = mongoose.model("Item", itemSchema);

export default Item;
