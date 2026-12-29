import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

/*
 * awaiting_payment -> pending -> confirmed -> completed
 *        |               |           |
 *     expired        cancelled   cancelled
 *
 * awaiting_payment holds the dates while the customer is on the Stripe page.
 * pending means paid and waiting for the owner to approve.
 */
export const BOOKING_STATUSES = [
  "awaiting_payment",
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "expired",
];

const bookingSchema = new mongoose.Schema(
  {
    item: { type: ObjectId, ref: "Item", required: true },
    user: { type: ObjectId, ref: "User", required: true },
    owner: { type: ObjectId, ref: "User", required: true },
    pickupDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    pickupLocation: { type: String, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: "awaiting_payment" },

    // Whole rupees. `price` is the rent; older bookings only have `price`.
    price: { type: Number, required: true },
    serviceFee: { type: Number, default: 0 },
    deposit: { type: Number, default: 0 },
    totalAmount: { type: Number },
    // Set when a cancellation leaves the owner with something other than the full rent
    ownerEarning: { type: Number },

    holdExpiresAt: { type: Date },
    stripeSessionId: { type: String },
    paymentIntentId: { type: String },
    paidAt: { type: Date },

    cancelledBy: { type: String, enum: ["user", "owner", "system"] },
    cancelReason: { type: String },
    refundAmount: { type: Number, default: 0 },
    // manual: no Stripe payment is linked (bookings from before online refunds)
    refundStatus: { type: String, enum: ["none", "pending", "succeeded", "failed", "manual"], default: "none" },
  },
  { timestamps: true },
);

bookingSchema.index({ item: 1, status: 1, pickupDate: 1 });
bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ owner: 1, createdAt: -1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
