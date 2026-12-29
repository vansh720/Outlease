// Tests never read .env: they use a throwaway database and fake Stripe, email and photo services.
import crypto from "crypto";
import http from "http";
import { after, before, beforeEach } from "node:test";

Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET: "test-secret",
  FRONTEND_URL: "https://outlease.test",
  STRIPE_SECRET_KEY: "sk_test_fake",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
  IMAGEKIT_URL_ENDPOINT: "https://img.test/demo",
  EMAIL_USER: "support@outlease.test",
  LOGIN_RATE_LIMIT: "100000",
  EMAIL_RATE_LIMIT: "100000",
  API_RATE_LIMIT: "100000",
});

const { default: mongoose } = await import("mongoose");
const { default: request } = await import("supertest");
const { default: app } = await import("../app.js");
const { default: stripe } = await import("../configs/stripe.js");
const { default: mailer } = await import("../configs/mailer.js");
const { default: imagekit } = await import("../configs/imageKit.js");
const { default: User } = await import("../models/User.js");
const { default: Item } = await import("../models/Item.js");
const { default: Booking } = await import("../models/Booking.js");
const { default: Review } = await import("../models/Review.js");
const { default: Message } = await import("../models/Messages.js");
const { signToken } = await import("../middleware/auth.js");
const { attachSocket } = await import("../socket.js");

export { app, Booking, Item, Message, Review, User, mongoose, signToken, stripe };
export const api = () => request(app);
export const auth = (user) => ({ Authorization: signToken(user._id) });

/* ---------- fakes ---------- */

export const fake = { sessions: new Map(), refunds: [], mails: [], failRefunds: false, failMail: false };

stripe.checkout.sessions.create = async (params) => {
  const id = `cs_${crypto.randomUUID()}`;
  const session = {
    id,
    url: `https://stripe.test/${id}`,
    status: "open",
    payment_status: "unpaid",
    payment_intent: null,
    metadata: params.metadata,
    params,
  };
  fake.sessions.set(id, session);
  return session;
};
stripe.checkout.sessions.retrieve = async (id) => {
  if (!fake.sessions.has(id)) throw new Error("No such session");
  return fake.sessions.get(id);
};
stripe.checkout.sessions.expire = async (id) => {
  const session = fake.sessions.get(id);
  if (session.status !== "open") throw new Error("Session is not open");
  session.status = "expired";
  return session;
};
stripe.refunds.create = async (params, options) => {
  if (fake.failRefunds) throw new Error("Stripe is down");
  fake.refunds.push({ ...params, key: options.idempotencyKey });
  return { id: "re_1" };
};
mailer.sendMail = async (mail) => {
  if (fake.failMail) throw new Error("SMTP is down");
  fake.mails.push(mail);
};
imagekit.files.upload = async ({ fileName, folder }) => ({ filePath: `${folder}/${fileName}` });

export const pay = (session) =>
  Object.assign(session, {
    status: "complete",
    payment_status: "paid",
    payment_intent: `pi_${session.id}`,
  });
export const lastSession = () => [...fake.sessions.values()].at(-1);

export const sendWebhook = (type, session, secret = "whsec_test") => {
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object: session } });
  return api()
    .post("/api/booking/webhook")
    .set("stripe-signature", stripe.webhooks.generateTestHeaderString({ payload, secret }))
    .set("Content-Type", "application/json")
    .send(payload);
};

/* ---------- database and server ---------- */

export const server = http.createServer(app);
export let baseUrl;

export const useTestServer = () => {
  before(async () => {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `test-${process.pid}` });
    await Promise.all([User, Item, Booking, Review, Message].map((model) => model.init()));
    attachSocket(server);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });
  beforeEach(async () => {
    await Promise.all([User, Item, Booking, Review, Message].map((model) => model.deleteMany({})));
    fake.sessions.clear();
    Object.assign(fake, { refunds: [], mails: [], failRefunds: false, failMail: false });
  });
  after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  });
};

/* ---------- data ---------- */

let counter = 0;
export const makeUser = (fields = {}) =>
  User.create({ name: "Asha", email: `user${++counter}@test.com`, password: "not-a-real-hash", ...fields });
export const makeOwner = () => makeUser({ name: "Omar", role: "owner" });
export const makeItem = (owner, fields = {}) =>
  Item.create({
    owner: owner._id,
    itemName: "Camera",
    brand: "Canon",
    model: "R5",
    image: "https://img.test/demo/items/a.jpg",
    images: ["https://img.test/demo/items/a.jpg"],
    year: 2022,
    category: "Photography",
    pricePerMonth: 3000,
    securityDeposit: 500,
    location: { type: "Point", coordinates: [76.7179, 30.7046] },
    locationName: "Mohali",
    description: "A camera",
    ...fields,
  });

const IST = 5.5 * 60 * 60 * 1000;
export const day = (offset) =>
  new Date(Date.now() + IST + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
export const dates = (from, to) => ({ pickupDate: day(from), returnDate: day(to) });

export const checkout = (user, item, from = 10, to = 20) =>
  api()
    .post("/api/booking/create-checkout")
    .set(auth(user))
    .send({ item: item._id, ...dates(from, to), pickupLocation: "Sector 70" });

// A paid booking that is waiting for the owner
export const paidBooking = async (user, item, from, to) => {
  const response = await checkout(user, item, from, to);
  if (response.status !== 200) throw new Error(response.body.message);
  await sendWebhook("checkout.session.completed", pay(lastSession()));
  return Booking.findById(lastSession().metadata.bookingId);
};
export const setStatus = (owner, booking, status) =>
  api().post("/api/booking/change-status").set(auth(owner)).send({ bookingId: booking._id, status });
