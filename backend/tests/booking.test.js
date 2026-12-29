import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  api, auth, Booking, checkout, dates, day, fake, Item, lastSession, makeItem, makeOwner, makeUser,
  paidBooking, pay, sendWebhook, setStatus, useTestServer,
} from "./helpers.js";
import { runBookingMaintenance } from "../services/bookingService.js";

useTestServer();

const setup = async (fields) => {
  const [owner, user] = await Promise.all([makeOwner(), makeUser()]);
  return { owner, user, item: await makeItem(owner, fields) };
};
const moveDates = (booking, from, to) =>
  Booking.updateOne(
    { _id: booking._id },
    { pickupDate: new Date(`${day(from)}T00:00:00Z`), returnDate: new Date(`${day(to)}T00:00:00Z`) },
  );

describe("price and dates", () => {
  it("quotes the same amount that Stripe charges", async () => {
    const { user, item } = await setup();
    const { body } = await api().post("/api/booking/quote").send({ item: item._id, ...dates(10, 20) });
    assert.deepEqual(body.quote, {
      available: true, days: 10, rent: 1000, serviceFee: 100, deposit: 500, total: 1600,
    });
    await checkout(user, item);
    const charged = lastSession().params.line_items.reduce((sum, l) => sum + l.price_data.unit_amount, 0);
    assert.equal(charged, 160000);
  });

  it("rejects reversed, same-day, past, far and malformed dates", async () => {
    const { user, item } = await setup();
    for (const [from, to] of [[20, 10], [10, 10], [-1, 5], [10, 400]]) {
      assert.equal((await checkout(user, item, from, to)).status, 400, `${from} to ${to}`);
    }
    for (const pickupDate of ["2027-02-31", "tomorrow", null, { $gt: "" }]) {
      const response = await api()
        .post("/api/booking/quote").send({ item: item._id, pickupDate, returnDate: day(20) });
      assert.equal(response.status, 400);
    }
    assert.equal(await Booking.countDocuments(), 0);
  });

  it("does not rent out own, hidden or deleted items", async () => {
    const { owner, user, item } = await setup();
    assert.equal((await checkout(owner, item)).status, 400);
    await Item.updateOne({ _id: item._id }, { isAvailable: false });
    assert.equal((await checkout(user, item)).status, 404);
    await Item.updateOne({ _id: item._id }, { isAvailable: true, isDeleted: true });
    assert.equal((await checkout(user, item)).status, 404);
  });
});

describe("payment", () => {
  it("has no way to create a booking without paying", async () => {
    const { user, item } = await setup();
    const old = await api().post("/api/booking/create").set(auth(user))
      .send({ item: item._id, ...dates(10, 20), pickupLocation: "x" });
    assert.equal(old.status, 404);

    await checkout(user, item);
    const verify = await api().post("/api/booking/verify-payment").set(auth(user))
      .send({ sessionId: lastSession().id });
    assert.equal(verify.body.status, "awaiting_payment");
    const { body } = await api().get("/api/booking/user").set(auth(user));
    assert.equal(body.bookings.length, 0);
  });

  it("refuses webhooks with a wrong signature", async () => {
    const { user, item } = await setup();
    await checkout(user, item);
    const response = await sendWebhook("checkout.session.completed", pay(lastSession()), "whsec_wrong");
    assert.equal(response.status, 400);
    assert.equal((await Booking.findOne()).status, "awaiting_payment");
  });

  it("confirms payment once, however many times it is reported", async () => {
    const { user, item } = await setup();
    await checkout(user, item);
    const session = pay(lastSession());
    const verify = () =>
      api().post("/api/booking/verify-payment").set(auth(user)).send({ sessionId: session.id });
    const results = await Promise.all([
      sendWebhook("checkout.session.completed", session), verify(),
      sendWebhook("checkout.session.completed", session), verify(),
    ]);
    results.forEach((r) => assert.equal(r.status, 200));
    const booking = await Booking.findOne();
    assert.equal(booking.status, "pending");
    assert.equal(booking.paymentIntentId, session.payment_intent);
    assert.equal(fake.mails.length, 2); // one to the customer, one to the owner
    assert.equal(fake.refunds.length, 0);
  });

  it("does not let another user claim a payment", async () => {
    const { user, item } = await setup();
    await checkout(user, item);
    const response = await api().post("/api/booking/verify-payment").set(auth(await makeUser()))
      .send({ sessionId: pay(lastSession()).id });
    assert.equal(response.status, 404);
  });

  it("keeps the booking when email is down", async () => {
    const { user, item } = await setup();
    fake.failMail = true;
    assert.equal((await paidBooking(user, item)).status, "pending");
  });
});

describe("availability", () => {
  it("blocks overlapping dates and allows others", async () => {
    const { user, item } = await setup();
    const other = await makeUser();
    await paidBooking(user, item, 10, 20);
    for (const [from, to] of [[10, 20], [12, 15], [5, 10], [20, 25], [5, 30]]) {
      assert.equal((await checkout(other, item, from, to)).status, 409, `${from} to ${to}`);
    }
    assert.equal((await checkout(other, item, 21, 25)).status, 200);
  });

  it("never sells the same dates twice under simultaneous requests", async () => {
    const { item } = await setup();
    const users = await Promise.all(Array.from({ length: 8 }, () => makeUser()));
    const results = await Promise.all(users.map((u) => checkout(u, item)));
    assert.ok(results.filter((r) => r.status === 200).length <= 1);
    assert.ok((await Booking.countDocuments()) <= 1);
  });

  it("lets a customer restart after leaving the Stripe page", async () => {
    const { user, item } = await setup();
    await checkout(user, item);
    const first = lastSession();
    assert.equal((await checkout(user, item, 12, 18)).status, 200);
    assert.equal(first.status, "expired");
    assert.equal(await Booking.countDocuments({ status: "awaiting_payment" }), 1);
  });

  it("does not charge twice when the first payment already went through", async () => {
    const { user, item } = await setup();
    await checkout(user, item);
    pay(lastSession());
    assert.equal((await checkout(user, item)).status, 409);
    assert.equal(await Booking.countDocuments({ status: "pending" }), 1);
  });

  it("frees the dates when a hold runs out, and refunds a late payment for taken dates", async () => {
    const { user, item } = await setup();
    await checkout(user, item);
    const lateSession = lastSession();
    await Booking.updateMany({}, { holdExpiresAt: new Date(Date.now() - 1000) });
    await runBookingMaintenance();

    const winner = await paidBooking(await makeUser(), item);
    await sendWebhook("checkout.session.completed", pay(lateSession));
    const late = await Booking.findOne({ user: user._id });
    assert.equal(late.status, "cancelled");
    assert.equal(late.refundStatus, "succeeded");
    assert.equal(fake.refunds[0].amount, 160000);
    assert.equal((await Booking.findById(winner._id)).status, "pending");
  });
});

describe("approval, cancellation and refunds", () => {
  it("runs from approval to completion and returns the deposit", async () => {
    const { owner, user, item } = await setup();
    const booking = await paidBooking(user, item);
    assert.equal((await setStatus(owner, booking, "completed")).status, 400);
    assert.equal((await setStatus(owner, booking, "confirmed")).status, 200);
    assert.equal((await setStatus(owner, booking, "completed")).status, 400); // not started
    await moveDates(booking, 0, 5);
    assert.equal((await setStatus(owner, booking, "completed")).status, 200);
    assert.equal(fake.refunds.length, 1);
    assert.equal(fake.refunds[0].amount, 50000);
  });

  it("refunds everything when the owner declines, and frees the dates", async () => {
    const { owner, user, item } = await setup();
    const booking = await paidBooking(user, item);
    assert.equal((await setStatus(owner, booking, "cancelled")).status, 200);
    assert.equal(fake.refunds[0].amount, 160000);
    assert.equal((await checkout(await makeUser(), item)).status, 200);
  });

  it("follows the customer cancellation terms", async () => {
    const { owner, user, item } = await setup();
    const cancel = (b) => api().post(`/api/booking/${b._id}/cancel`).set(auth(user));

    await cancel(await paidBooking(user, item, 10, 20)); // not approved yet
    assert.equal(fake.refunds.at(-1).amount, 160000);

    const early = await paidBooking(user, item, 10, 20);
    await setStatus(owner, early, "confirmed");
    await cancel(early);
    assert.equal(fake.refunds.at(-1).amount, 150000);

    const late = await paidBooking(user, item, 10, 20);
    await setStatus(owner, late, "confirmed");
    await moveDates(late, 1, 11);
    const { body } = await api().get("/api/booking/user").set(auth(user));
    assert.equal(body.bookings[0].cancelRefund, 1000); // what the customer is shown first
    await cancel(late);
    assert.equal(fake.refunds.at(-1).amount, 100000);
    assert.equal((await Booking.findById(late._id)).ownerEarning, 500);

    const started = await paidBooking(user, item, 10, 20);
    await setStatus(owner, started, "confirmed");
    await moveDates(started, 0, 11);
    assert.equal((await cancel(started)).status, 400);
    assert.equal(fake.refunds.length, 3);
  });

  it("refunds once when both sides cancel together", async () => {
    const { owner, user, item } = await setup();
    const booking = await paidBooking(user, item);
    const cancel = () => api().post(`/api/booking/${booking._id}/cancel`).set(auth(user));
    await Promise.all([cancel(), setStatus(owner, booking, "cancelled"), cancel()]);
    assert.equal(fake.refunds.length, 1);
  });

  it("records a failed refund and alerts support", async () => {
    const { owner, user, item } = await setup();
    const booking = await paidBooking(user, item);
    fake.failRefunds = true;
    await setStatus(owner, booking, "cancelled");
    const saved = await Booking.findById(booking._id);
    assert.equal(saved.status, "cancelled");
    assert.equal(saved.refundStatus, "failed");
    assert.ok(fake.mails.some((m) => m.to === "support@outlease.test" && /refund/.test(m.subject)));
  });

  it("closes and refunds requests the owner never answered", async () => {
    const { user, item } = await setup();
    const booking = await paidBooking(user, item);
    await moveDates(booking, -1, 5);
    await runBookingMaintenance();
    assert.equal((await Booking.findById(booking._id)).status, "cancelled");
    assert.equal(fake.refunds[0].amount, 160000);
  });

  it("rejects strangers, other owners and made-up statuses", async () => {
    const { owner, user, item } = await setup();
    const booking = await paidBooking(user, item);
    assert.equal((await setStatus(await makeOwner(), booking, "confirmed")).status, 404);
    assert.equal((await setStatus(user, booking, "confirmed")).status, 403);
    for (const status of ["consfirmed", "pending", undefined, { $ne: 1 }]) {
      assert.equal((await setStatus(owner, booking, status)).status, 400);
    }
    const stranger = await makeUser();
    assert.equal((await api().post(`/api/booking/${booking._id}/cancel`).set(auth(stranger))).status, 404);
  });
});

describe("bookings from the old version", () => {
  // The old code saved bookings as completed, with only a price
  const legacy = (user, item, from, to) =>
    Booking.collection.insertOne({
      item: item._id, user: user._id, owner: item.owner, status: "completed", price: 1000,
      pickupDate: new Date(`${day(from)}T00:00:00Z`), returnDate: new Date(`${day(to)}T00:00:00Z`),
      pickupLocation: "x", createdAt: new Date(), updatedAt: new Date(),
    });

  it("still lists them, blocks their dates and counts their revenue", async () => {
    const { owner, user, item } = await setup();
    await legacy(user, item, 10, 20);
    const { body } = await api().get("/api/booking/user").set(auth(user));
    assert.equal(body.bookings[0].price, 1000);
    assert.equal(body.bookings[0].canReview, false);
    assert.equal((await checkout(await makeUser(), item)).status, 409);
    const dashboard = await api().get("/api/owner/dashboard").set(auth(owner));
    assert.equal(dashboard.body.dashboardData.monthlyRevenue, 1000);
  });
});

describe("dashboard and reviews", () => {
  it("separates this month's revenue from the total", async () => {
    const { owner, user, item } = await setup();
    const old = await paidBooking(user, item, 10, 20);
    await setStatus(owner, old, "confirmed");
    await Booking.updateOne({ _id: old._id }, { paidAt: new Date(Date.now() - 40 * 86400000) });
    const recent = await paidBooking(user, item, 30, 40);
    await setStatus(owner, recent, "confirmed");
    await paidBooking(user, item, 50, 60); // still pending: not revenue
    const { body } = await api().get("/api/owner/dashboard").set(auth(owner));
    assert.equal(body.dashboardData.monthlyRevenue, 1000);
    assert.equal(body.dashboardData.totalRevenue, 2000);
    assert.equal(body.dashboardData.pendingBookings, 1);
    assert.equal(body.dashboardData.totalBookings, 3);
  });

  it("accepts one review per completed rental", async () => {
    const { owner, user, item } = await setup();
    const booking = await paidBooking(user, item);
    const review = (who, rating) =>
      api().post(`/api/booking/${booking._id}/review`).set(auth(who)).send({ rating, comment: "Good" });
    assert.equal((await review(user, 4)).status, 400);
    await setStatus(owner, booking, "confirmed");
    await moveDates(booking, 0, 5);
    await setStatus(owner, booking, "completed");
    assert.equal((await review(owner, 5)).status, 404);
    assert.equal((await review(user, 9)).status, 400);
    assert.equal((await review(user, 4)).status, 201);
    assert.equal((await review(user, 5)).status, 409);
    const { body } = await api().get(`/api/items/${item._id}`);
    assert.equal(body.item.ratingAverage, 4);
    assert.equal(body.item.ratingCount, 1);
  });
});
