import stripe from "../configs/stripe.js";
import { frontendUrl } from "../configs/env.js";
import Booking from "../models/Booking.js";
import Item from "../models/Item.js";
import User from "../models/User.js";
import { emitToUser } from "../realtime.js";
import AppError from "../utils/AppError.js";
import { parseBookingDates, todayInIndia } from "../utils/dates.js";
import { sendEmail } from "../utils/email.js";
import { calculatePrice, cancellationTerms } from "../utils/pricing.js";
import { asObjectId, asString } from "../utils/validate.js";

// Stripe does not allow a checkout session to expire in under 30 minutes
const SESSION_MINUTES = 31;
const HOLD_MINUTES = SESSION_MINUTES + 4;
const minutesFromNow = (minutes) => new Date(Date.now() + minutes * 60 * 1000);

/* ---------- availability ---------- */

const conflictQuery = (itemId, start, end, excludeId) => ({
  item: itemId,
  pickupDate: { $lte: end },
  returnDate: { $gte: start },
  $or: [
    { status: { $in: ["pending", "confirmed", "completed"] } },
    { status: "awaiting_payment", holdExpiresAt: { $gt: new Date() } },
  ],
  ...(excludeId && { _id: { $ne: excludeId } }),
});

const findBookableItem = async (itemId) => {
  const item = await Item.findOne({
    _id: asObjectId(itemId, "Item"),
    isAvailable: true,
    isDeleted: { $ne: true },
    owner: { $ne: null },
  });
  if (!item) throw new AppError(404, "This item is not available for rent");
  return item;
};

export const getQuote = async ({ item: itemId, pickupDate, returnDate }) => {
  const item = await findBookableItem(itemId);
  const { start, end } = parseBookingDates(pickupDate, returnDate);
  const conflict = await Booking.exists(conflictQuery(item._id, start, end));
  return { available: !conflict, ...calculatePrice(item, start, end) };
};

/* ---------- notifications ---------- */

const notifyChange = (booking) => {
  const payload = { bookingId: booking._id.toString(), status: booking.status };
  emitToUser(booking.user, "bookingUpdate", payload);
  emitToUser(booking.owner, "bookingUpdate", payload);
};

const emailParty = async (booking, party, { rows = [], ...content }) => {
  const [person, item] = await Promise.all([
    User.findById(booking[party]).select("name email"),
    Item.findById(booking.item).select("itemName"),
  ]);
  if (!person) return;
  await sendEmail({
    to: person.email,
    greeting: person.name,
    rows: [
      ["Item", item?.itemName || "Item"],
      ["Pickup", booking.pickupDate.toUTCString().slice(0, 16)],
      ["Return", booking.returnDate.toUTCString().slice(0, 16)],
      ["Location", booking.pickupLocation],
      ...rows,
    ],
    button:
      party === "owner"
        ? { path: "/owner/manage-bookings", label: "Manage Bookings" }
        : { path: "/my-bookings", label: "View My Bookings" },
    ...content,
  });
};

/* ---------- refunds ---------- */

const refundText = (booking) => {
  if (!booking.refundAmount) return "No refund is due.";
  if (booking.refundStatus === "succeeded") {
    return `A refund of ₹${booking.refundAmount} is on its way and usually arrives in 5 to 10 working days.`;
  }
  return `A refund of ₹${booking.refundAmount} is due. Our team will process it and contact you.`;
};

// The booking must already be in its final state, so two requests can never refund twice.
const issueRefund = async (booking, amount) => {
  if (amount <= 0) return booking;

  let refundStatus = "manual";
  if (booking.paymentIntentId) {
    try {
      await stripe.refunds.create(
        {
          payment_intent: booking.paymentIntentId,
          amount: amount * 100,
          metadata: { bookingId: booking._id.toString() },
        },
        { idempotencyKey: `refund-${booking._id}` },
      );
      refundStatus = "succeeded";
    } catch (error) {
      console.error(`Refund for booking ${booking._id} failed:`, error.message);
      refundStatus = "failed";
    }
  }
  if (refundStatus !== "succeeded") {
    await sendEmail({
      to: process.env.EMAIL_USER,
      subject: "Action needed: refund a booking by hand",
      heading: "Refund needed",
      greeting: "team",
      intro: "This refund could not be made automatically. Please make it from the Stripe dashboard.",
      rows: [
        ["Booking", booking._id],
        ["Stripe payment", booking.paymentIntentId || "not linked"],
        ["Amount", `₹${amount}`],
      ],
    });
  }
  return Booking.findByIdAndUpdate(
    booking._id,
    { refundAmount: amount, refundStatus },
    { returnDocument: "after" },
  );
};

// Changes the status only if it is still one of `from`; returns null if someone else got there first
const transition = (bookingId, from, changes) =>
  Booking.findOneAndUpdate({ _id: bookingId, status: { $in: from } }, changes, { returnDocument: "after" });

const cancelBooking = async (booking, { from, by, reason, refundAmount, ownerEarning = 0 }) => {
  const cancelled = await transition(booking._id, from, {
    status: "cancelled",
    cancelledBy: by,
    cancelReason: reason,
    ownerEarning,
    refundAmount,
    refundStatus: refundAmount > 0 ? "pending" : "none",
  });
  if (!cancelled) throw new AppError(409, "This booking has just changed. Please refresh and try again");

  const settled = await issueRefund(cancelled, refundAmount);
  notifyChange(settled);
  await Promise.all([
    emailParty(settled, "user", {
      subject: "Your booking was cancelled",
      heading: "Booking Cancelled",
      intro: `${reason}\n${refundText(settled)}`,
    }),
    // An owner who declined does not need an email about it
    by !== "owner" &&
      emailParty(settled, "owner", {
        subject: "A booking was cancelled",
        heading: "Booking Cancelled",
        intro: reason,
        rows: ownerEarning ? [["Your earning", `₹${ownerEarning}`]] : [],
      }),
  ]);
  return settled;
};

const fullAmount = (booking) => booking.totalAmount ?? booking.price;

/* ---------- checkout ---------- */

const releaseHold = async (hold) => {
  if (hold.stripeSessionId) {
    try {
      await stripe.checkout.sessions.expire(hold.stripeSessionId);
    } catch {
      // Stripe refuses to expire a session that is already paid or expired
      const session = await stripe.checkout.sessions.retrieve(hold.stripeSessionId);
      if (session.payment_status === "paid") {
        await finalizePaidSession(session);
        throw new AppError(409, "You have already paid for this booking. See My Bookings");
      }
      if (session.status !== "expired") throw new AppError(409, "Your last payment is still being processed");
    }
  }
  await transition(hold._id, ["awaiting_payment"], { status: "expired" });
};

export const startCheckout = async (user, body) => {
  const item = await findBookableItem(body.item);
  if (item.owner.equals(user._id)) throw new AppError(400, "You cannot rent your own item");
  const { start, end } = parseBookingDates(body.pickupDate, body.returnDate);
  const pickupLocation = asString(body.pickupLocation, "Pickup location", { max: 300 });

  // Someone who left the Stripe page and came back must not be blocked by their own hold
  const ownHolds = await Booking.find({ item: item._id, user: user._id, status: "awaiting_payment" });
  for (const hold of ownHolds) await releaseHold(hold);

  const { days, rent, serviceFee, deposit, total } = calculatePrice(item, start, end);

  // Save first, then look for conflicts: of two simultaneous requests at least one sees the other,
  // so the same dates can never be sold twice.
  const booking = await Booking.create({
    item: item._id,
    user: user._id,
    owner: item.owner,
    pickupDate: start,
    returnDate: end,
    pickupLocation,
    price: rent,
    serviceFee,
    deposit,
    totalAmount: total,
    holdExpiresAt: minutesFromNow(HOLD_MINUTES),
  });
  if (await Booking.exists(conflictQuery(item._id, start, end, booking._id))) {
    await Booking.deleteOne({ _id: booking._id });
    throw new AppError(409, "This item is already booked for these dates");
  }

  const line = (name, amount) => ({
    price_data: { currency: "inr", product_data: { name }, unit_amount: amount * 100 },
    quantity: 1,
  });

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: user.email,
      line_items: [
        line(`${item.itemName} (${days} ${days === 1 ? "day" : "days"})`, rent),
        ...(serviceFee ? [line("Service fee", serviceFee)] : []),
        ...(deposit ? [line("Refundable security deposit", deposit)] : []),
      ],
      expires_at: Math.floor(minutesFromNow(SESSION_MINUTES).getTime() / 1000),
      success_url: `${frontendUrl()}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl()}/item/${item._id}`,
      metadata: { bookingId: booking._id.toString() },
    });
  } catch (error) {
    await Booking.deleteOne({ _id: booking._id });
    console.error("Stripe checkout failed:", error.message);
    throw new AppError(
      502,
      error.code === "amount_too_small"
        ? "The total is below the minimum card payment. Please choose more days"
        : "Payment could not be started. Please try again",
    );
  }
  await Booking.updateOne({ _id: booking._id }, { stripeSessionId: session.id });
  return session.url;
};

/*
 * Turns a paid Stripe session into a pending booking. Called by the webhook and by the
 * success page, in any order and any number of times.
 */
export const finalizePaidSession = async (session) => {
  if (session.payment_status !== "paid") return null;
  const bookingId = session.metadata?.bookingId;
  if (!bookingId) return null;

  const before = await Booking.findOneAndUpdate(
    { _id: bookingId, status: { $in: ["awaiting_payment", "expired"] } },
    {
      status: "pending",
      paidAt: new Date(),
      paymentIntentId:
        typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
    },
    { returnDocument: "before" },
  );
  const booking = await Booking.findById(bookingId);
  if (!before || !booking) return booking;

  // If the hold ran out before the payment was reported, someone else may have the dates now
  const holdLapsed = before.status === "expired" || before.holdExpiresAt <= new Date();
  if (
    holdLapsed &&
    (await Booking.exists(conflictQuery(booking.item, booking.pickupDate, booking.returnDate, booking._id)))
  ) {
    return cancelBooking(booking, {
      from: ["pending"],
      by: "system",
      reason: "These dates were taken before your payment reached us, so the booking could not be kept.",
      refundAmount: fullAmount(booking),
    });
  }

  notifyChange(booking);
  await Promise.all([
    emailParty(booking, "user", {
      subject: "Payment received: waiting for the owner",
      heading: "Booking Request Sent",
      intro:
        "We have received your payment and sent your request to the owner. If they decline, you get a full refund.",
      total: `Total paid: ₹${booking.totalAmount}`,
    }),
    emailParty(booking, "owner", {
      subject: "New booking request",
      heading: "New Booking Request",
      intro: "A customer has paid and is waiting for your approval.",
      rows: [["Your earning", `₹${booking.price}`]],
    }),
  ]);
  return booking;
};

export const expireSession = async (session) => {
  if (!session.metadata?.bookingId) return;
  await transition(session.metadata.bookingId, ["awaiting_payment"], { status: "expired" });
};

/* ---------- customer and owner actions ---------- */

export const cancelByUser = async (booking) => {
  const terms = cancellationTerms(booking);
  if (!terms.allowed) throw new AppError(400, "This booking can no longer be cancelled online");
  return cancelBooking(booking, {
    from: [booking.status],
    by: "user",
    reason: "The customer cancelled this booking.",
    refundAmount: terms.refundAmount,
    ownerEarning: terms.ownerEarning,
  });
};

export const changeStatusByOwner = async (booking, status) => {
  const today = todayInIndia();

  if (status === "confirmed" && booking.status === "pending") {
    const confirmed = await transition(booking._id, ["pending"], { status: "confirmed" });
    if (!confirmed) throw new AppError(409, "This booking has just changed. Please refresh and try again");
    notifyChange(confirmed);
    await emailParty(confirmed, "user", {
      subject: "Booking confirmed",
      heading: "Booking Confirmation",
      intro: "The owner has approved your booking. Here are your details:",
      total: `Total paid: ₹${fullAmount(confirmed)}`,
    });
    return confirmed;
  }

  if (status === "cancelled" && ["pending", "confirmed"].includes(booking.status)) {
    if (booking.status === "confirmed" && booking.pickupDate <= today) {
      throw new AppError(400, "The rental has started. Mark it as completed when the item is returned");
    }
    return cancelBooking(booking, {
      from: [booking.status],
      by: "owner",
      reason: "The owner is not able to rent this item for your dates.",
      refundAmount: fullAmount(booking),
    });
  }

  if (status === "completed" && booking.status === "confirmed") {
    if (booking.pickupDate > today) throw new AppError(400, "The rental has not started yet");
    const deposit = booking.deposit || 0;
    const completed = await transition(booking._id, ["confirmed"], {
      status: "completed",
      refundAmount: deposit,
      refundStatus: deposit ? "pending" : "none",
    });
    if (!completed) throw new AppError(409, "This booking has just changed. Please refresh and try again");
    const settled = await issueRefund(completed, deposit);
    notifyChange(settled);
    await emailParty(settled, "user", {
      subject: "Rental completed",
      heading: "Rental Completed",
      intro: `Thank you for renting with Outlease. ${deposit ? `This is your security deposit. ${refundText(settled)}` : ""} You can now leave a review.`,
    });
    return settled;
  }

  throw new AppError(400, `A ${booking.status} booking cannot be changed to ${asString(status, "Status")}`);
};

/* ---------- housekeeping ---------- */

// Frees lapsed holds and refunds requests the owner never answered
export const runBookingMaintenance = async () => {
  await Booking.updateMany(
    { status: "awaiting_payment", holdExpiresAt: { $lte: new Date() } },
    { status: "expired" },
  );
  const unanswered = await Booking.find({
    status: "pending",
    paidAt: { $exists: true },
    pickupDate: { $lt: todayInIndia() },
  }).limit(50);
  for (const booking of unanswered) {
    try {
      await cancelBooking(booking, {
        from: ["pending"],
        by: "system",
        reason: "The owner did not answer before the pickup date.",
        refundAmount: fullAmount(booking),
      });
    } catch (error) {
      console.error(`Could not close booking ${booking._id}:`, error.message);
    }
  }
};
