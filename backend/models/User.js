import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    // select:false keeps secrets out of every query and populate that does not ask for them
    password: { type: String, required: true, select: false },
    passwordChangedAt: { type: Date },
    role: { type: String, enum: ["owner", "user"], default: "user" },
    image: { type: String, default: "" },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Item" }],
    emailVerified: { type: Boolean, default: false },
    // Only hashes of the emailed tokens are stored
    verifyTokenHash: { type: String, select: false },
    verifyTokenExpires: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

export default User;
