import express from "express";
import {
  cancelUserBooking,
  changeBookingStatus,
  createCheckoutSession,
  createReview,
  getOwnerBookings,
  getUserBookings,
  quote,
  verifyPayment,
} from "../controllers/bookingController.js";
import { protect, requireOwner, requireVerifiedEmail } from "../middleware/auth.js";

const bookingRouter = express.Router();

// The Stripe webhook is in app.js because it needs the unparsed body
bookingRouter.post("/quote", quote);
bookingRouter.post("/create-checkout", protect, requireVerifiedEmail, createCheckoutSession);
bookingRouter.post("/verify-payment", protect, verifyPayment);
bookingRouter.get("/user", protect, getUserBookings);
bookingRouter.get("/owner", protect, requireOwner, getOwnerBookings);
bookingRouter.post("/change-status", protect, requireOwner, changeBookingStatus);
bookingRouter.post("/:id/cancel", protect, cancelUserBooking);
bookingRouter.post("/:id/review", protect, createReview);

export default bookingRouter;
