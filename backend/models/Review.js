import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const reviewSchema = new mongoose.Schema(
  {
    booking: { type: ObjectId, ref: "Booking", required: true, unique: true },
    item: { type: ObjectId, ref: "Item", required: true },
    user: { type: ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true },
);

reviewSchema.index({ item: 1, createdAt: -1 });

export default mongoose.model("Review", reviewSchema);
