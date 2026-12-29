import stripe from "../configs/stripe.js";
import Booking from "../models/Booking.js";
import Item from "../models/Item.js";
import Review from "../models/Review.js";
import {
  cancelByUser,
  changeStatusByOwner,
  expireSession,
  finalizePaidSession,
  getQuote,
  startCheckout,
} from "../services/bookingService.js";
import AppError from "../utils/AppError.js";
import { todayInIndia } from "../utils/dates.js";
import { cancellationTerms } from "../utils/pricing.js";
import { asNumber, asObjectId, asPage, asString } from "../utils/validate.js";

const VISIBLE = { $nin: ["awaiting_payment", "expired"] };
const ITEM_FIELDS = "itemName brand model image locationName";

// Same error for "missing" and "not yours", so booking IDs cannot be probed
const findOwnBooking = async (bookingId, party, userId) => {
  const booking = await Booking.findOne({ _id: asObjectId(bookingId, "Booking"), [party]: userId });
  if (!booking) throw new AppError(404, "Booking not found");
  return booking;
};

// Price and availability for a date range
export const quote = async (req, res) => {
  res.json({ success: true, quote: await getQuote(req.body ?? {}) });
};

export const createCheckoutSession = async (req, res) => {
  res.json({ success: true, url: await startCheckout(req.user, req.body ?? {}) });
};

// Called by Stripe. The signature check is what makes the event trustworthy.
export const stripeWebhook = async (req, res) => {
  if (!process.env.STRIPE_WEBHOOK_SECRET) throw new AppError(503, "Webhook is not configured");
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new AppError(400, "Invalid signature");
  }

  const session = event.data.object;
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) {
    await finalizePaidSession(session);
  } else if (event.type === "checkout.session.expired") {
    await expireSession(session);
  }
  res.json({ received: true });
};

// Called by the success page, in case the customer gets there before the webhook
export const verifyPayment = async (req, res) => {
  const sessionId = asString(req.body?.sessionId, "Session", { max: 200 });
  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    throw new AppError(404, "Payment not found");
  }
  const booking = await findOwnBooking(session.metadata?.bookingId, "user", req.user._id);
  const finalized = await finalizePaidSession(session);
  res.json({ success: true, status: (finalized ?? booking).status });
};

export const getUserBookings = async (req, res) => {
  const { page, limit, skip } = asPage(req.query, 10);
  const filter = { user: req.user._id, status: VISIBLE };
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .select("-stripeSessionId -paymentIntentId")
      .populate("item", ITEM_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);
  const reviewed = await Review.find({ booking: { $in: bookings.map((b) => b._id) } }).distinct("booking");
  const reviewedIds = new Set(reviewed.map(String));

  res.json({
    success: true,
    bookings: bookings.map((booking) => {
      const { allowed, refundAmount } = cancellationTerms(booking);
      return {
        ...booking,
        canCancel: allowed,
        cancelRefund: refundAmount,
        canReview:
          Boolean(booking.item) &&
          booking.status === "completed" &&
          booking.pickupDate <= todayInIndia() &&
          !reviewedIds.has(booking._id.toString()),
      };
    }),
    page,
    pages: Math.ceil(total / limit),
  });
};

export const getOwnerBookings = async (req, res) => {
  const { page, limit, skip } = asPage(req.query, 10);
  const filter = { owner: req.user._id, status: VISIBLE };
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .select("-stripeSessionId -paymentIntentId")
      .populate("item", ITEM_FIELDS)
      .populate("user", "name email image")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);
  const today = todayInIndia();
  res.json({
    success: true,
    bookings: bookings.map((booking) => ({ ...booking, hasStarted: booking.pickupDate <= today })),
    page,
    pages: Math.ceil(total / limit),
  });
};

export const cancelUserBooking = async (req, res) => {
  const booking = await findOwnBooking(req.params.id, "user", req.user._id);
  const { refundAmount, refundStatus } = await cancelByUser(booking);
  res.json({
    success: true,
    message:
      refundAmount && refundStatus !== "succeeded"
        ? `Booking cancelled. Our team will send your ₹${refundAmount} refund`
        : `Booking cancelled. Refund: ₹${refundAmount}`,
  });
};

export const changeBookingStatus = async (req, res) => {
  const booking = await findOwnBooking(req.body?.bookingId, "owner", req.user._id);
  await changeStatusByOwner(booking, req.body.status);
  res.json({ success: true, message: "Booking updated" });
};

export const createReview = async (req, res) => {
  const booking = await findOwnBooking(req.params.id, "user", req.user._id);
  if (booking.status !== "completed" || booking.pickupDate > todayInIndia()) {
    throw new AppError(400, "You can review an item after the rental is completed");
  }
  const rating = asNumber(req.body?.rating, "Rating", { min: 1, max: 5, integer: true });
  const comment = asString(req.body.comment, "Comment", { max: 1000, optional: true });

  try {
    await Review.create({ booking: booking._id, item: booking.item, user: req.user._id, rating, comment });
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, "You have already reviewed this rental");
    throw error;
  }

  const [stats] = await Review.aggregate([
    { $match: { item: booking.item } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Item.updateOne(
    { _id: booking.item },
    { ratingAverage: Math.round(stats.average * 10) / 10, ratingCount: stats.count },
  );
  res.status(201).json({ success: true, message: "Thank you for your review" });
};
