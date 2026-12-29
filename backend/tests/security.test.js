import assert from "node:assert/strict";
import { describe, it } from "node:test";
import jwt from "jsonwebtoken";
import { io } from "socket.io-client";
import {
  api, auth, baseUrl, fake, Item, makeItem, makeOwner, makeUser, Message, paidBooking, signToken, User,
  useTestServer,
} from "./helpers.js";
import mailer, { sendWithBrevo } from "../configs/mailer.js";

useTestServer();

const register = (fields = {}) =>
  api().post("/api/user/register")
    .send({ name: "Asha", email: "Asha@Test.com", password: "password1", ...fields });
const login = (email, password) => api().post("/api/user/login").send({ email, password });
const linkToken = () => /token=([0-9a-f]{64})/.exec(fake.mails.at(-1).html)[1];
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

describe("login tokens", () => {
  it("refuses forged, unsigned, expired and old never-expiring tokens", async () => {
    const id = (await makeUser())._id.toString();
    const bad = [
      jwt.sign({ id }, "attacker", { expiresIn: "7d" }),
      jwt.sign({ id }, null, { algorithm: "none" }),
      jwt.sign({ id }, "test-secret", { expiresIn: -10 }),
      jwt.sign(id, "test-secret"),
      jwt.sign({ id }, "test-secret"),
      "junk",
    ];
    for (const token of bad) {
      assert.equal((await api().get("/api/user/data").set({ Authorization: token })).status, 401);
    }
    assert.equal((await api().get("/api/user/data")).status, 401);
    assert.equal((await api().get("/api/user/data").set({ Authorization: signToken(id) })).status, 200);
  });

  it("refuses the token of a deleted user", async () => {
    const user = await makeUser();
    await User.deleteOne({ _id: user._id });
    assert.equal((await api().get("/api/user/data").set(auth(user))).status, 401);
  });
});

describe("accounts", () => {
  it("registers, logs in and never returns secrets", async () => {
    const created = await register();
    assert.equal(created.status, 201);
    assert.equal((await register({ email: "asha@test.com" })).status, 409);
    assert.equal((await login("ASHA@test.com", "password1")).status, 200);
    const { body } = await api().get("/api/user/data").set({ Authorization: created.body.token });
    assert.equal(body.user.email, "asha@test.com");
    assert.ok(!/password|hash/i.test(JSON.stringify(body)));
  });

  it("still logs in accounts that were saved with capitals", async () => {
    await register();
    await User.updateOne({}, { email: "Asha@Test.com" });
    assert.equal((await login("Asha@Test.com", "password1")).status, 200);
  });

  it("gives the same answer for an unknown email and a wrong password", async () => {
    await register();
    const wrong = await login("asha@test.com", "password2");
    const unknown = await login("nobody@test.com", "password2");
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, unknown.body);
  });

  it("refuses query objects and bad input", async () => {
    await register();
    assert.equal((await login({ $ne: null }, "password1")).status, 400);
    assert.equal((await login("asha@test.com", { $ne: null })).status, 400);
    assert.equal((await register({ email: "b@test.com", password: "short" })).status, 400);
    assert.equal((await register({ email: "nope" })).status, 400);
    assert.equal((await api().post("/api/user/login").type("json").send("{bad")).status, 400);
    assert.equal((await api().post("/api/user/login")).status, 400);
  });

  it("limits repeated failed logins", async () => {
    process.env.LOGIN_RATE_LIMIT = "3";
    try {
      const statuses = [];
      for (let i = 0; i < 12; i++) statuses.push((await login("nobody@test.com", "password2")).status);
      assert.ok(statuses.includes(429));
    } finally {
      process.env.LOGIN_RATE_LIMIT = "100000";
    }
  });
});

describe("mail", () => {
  it("does not make people wait for a slow mail server", async (t) => {
    t.mock.method(mailer, "sendMail", () => new Promise(() => {})); // never answers
    const body = { name: "Asha", email: "asha@test.com", password: "password1" };
    const request = api().post("/api/user/register").send(body).timeout(5000);
    assert.equal((await request).status, 201);
  });

  it("sends through Brevo and reports a refusal", async (t) => {
    const mail = {
      from: { name: "Outlease", address: "us@test.com" }, to: "you@test.com", subject: "Hi", html: "<p>Hi</p>",
    };
    const post = t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 201 }));
    await sendWithBrevo(mail);
    const [url, { body }] = post.mock.calls[0].arguments;
    assert.equal(url, "https://api.brevo.com/v3/smtp/email");
    assert.deepEqual(JSON.parse(body), {
      sender: { name: "Outlease", email: "us@test.com" },
      to: [{ email: "you@test.com" }],
      subject: "Hi",
      htmlContent: "<p>Hi</p>",
    });
    post.mock.mockImplementation(async () => new Response("bad key", { status: 401 }));
    await assert.rejects(sendWithBrevo(mail), /401: bad key/);
  });
});

describe("email verification and password reset", () => {
  it("verifies an email once", async () => {
    await register();
    const token = linkToken();
    const verify = () => api().post("/api/user/verify-email").send({ token });
    assert.equal((await verify()).status, 200);
    assert.equal((await User.findOne()).emailVerified, true);
    assert.equal((await verify()).status, 400);
  });

  it("resets the password, signs out old sessions and works once", async () => {
    const { body } = await register();
    await api().post("/api/user/forgot-password").send({ email: "asha@test.com" });
    const token = linkToken();
    assert.equal((await User.findOne().select("+resetTokenHash")).resetTokenHash.includes(token), false);

    await new Promise((resolve) => setTimeout(resolve, 1100)); // token times have one-second precision
    const reset = () => api().post("/api/user/reset-password").send({ token, password: "new-password" });
    assert.equal((await reset()).status, 200);
    assert.equal((await reset()).status, 400);
    assert.equal((await login("asha@test.com", "password1")).status, 401);
    const fresh = await login("asha@test.com", "new-password");
    assert.equal(fresh.status, 200);
    assert.equal((await api().get("/api/user/data").set({ Authorization: body.token })).status, 401);
    assert.equal((await api().get("/api/user/data").set({ Authorization: fresh.body.token })).status, 200);
  });

  it("refuses expired links and does not reveal who has an account", async () => {
    await register();
    const known = await api().post("/api/user/forgot-password").send({ email: "asha@test.com" });
    const token = linkToken();
    const unknown = await api().post("/api/user/forgot-password").send({ email: "no@test.com" });
    assert.deepEqual(known.body, unknown.body);
    await User.updateOne({}, { resetTokenExpires: new Date(Date.now() - 1) });
    const response = await api().post("/api/user/reset-password").send({ token, password: "new-password" });
    assert.equal(response.status, 400);
  });
});

describe("private data", () => {
  it("does not send customer password hashes to owners", async () => {
    const [owner, user] = await Promise.all([makeOwner(), makeUser()]);
    await paidBooking(user, await makeItem(owner));
    const response = await api().get("/api/booking/owner").set(auth(owner));
    assert.equal(response.body.bookings[0].user.name, "Asha");
    assert.ok(!/password|not-a-real-hash|paymentIntent/.test(response.text));
  });

  it("shows a chat only to the people in it", async () => {
    const [a, b, c] = await Promise.all([makeUser(), makeUser(), makeUser()]);
    await Message.create({ sender: a._id, receiver: b._id, text: "secret" });
    assert.equal((await api().get(`/api/messages/${b._id}`)).status, 401);
    assert.equal((await api().get("/api/messages/conversations")).status, 401);
    assert.equal((await api().get(`/api/messages/${b._id}`).set(auth(a))).body.messages.length, 1);
    assert.equal((await api().get(`/api/messages/${b._id}`).set(auth(c))).body.messages.length, 0);
    const mine = await api().get("/api/messages/conversations").set(auth(b));
    assert.equal(mine.body.conversations[0].lastMessage, "secret");
  });

  it("escapes HTML in support emails", async () => {
    await api().post("/api/support")
      .send({ name: "<img src=x>", email: "a@test.com", message: "<script>alert(1)</script>" });
    assert.ok(!/<script>|<img/.test(fake.mails[0].html));
    assert.equal(fake.mails[0].replyTo, "a@test.com");
  });

  it("allows only the site's own origin", async () => {
    const good = await api().get("/api/items").set("Origin", "https://outlease.test");
    const evil = await api().get("/api/items").set("Origin", "https://evil.test");
    assert.equal(good.headers["access-control-allow-origin"], "https://outlease.test");
    assert.equal(evil.headers["access-control-allow-origin"], undefined);
  });
});

describe("chat socket", () => {
  const connect = (token) =>
    new Promise((resolve, reject) => {
      const socket = io(baseUrl, { auth: { token }, reconnection: false, forceNew: true });
      socket.on("connect", () => resolve(socket));
      socket.on("connect_error", reject);
    });
  const next = (socket) => new Promise((resolve) => socket.once("receiveMessage", resolve));

  it("refuses connections without a valid login", async () => {
    await assert.rejects(connect(undefined), /unauthorized/);
    await assert.rejects(connect("junk"), /unauthorized/);
  });

  it("delivers to every tab and ignores a claimed sender", async () => {
    const [a, b, victim] = await Promise.all([makeUser(), makeUser(), makeUser()]);
    const sockets = await Promise.all([a, b, b].map((u) => connect(signToken(u._id))));
    const [from, tab1, tab2] = sockets;
    const received = Promise.all([next(from), next(tab1), next(tab2)]);
    const reply = await from.emitWithAck("sendMessage", {
      sender: victim._id.toString(), receiver: b._id.toString(), text: "hi",
    });
    assert.equal(reply.success, true);
    for (const message of await received) assert.equal(message.sender, a._id.toString());

    for (const bad of [null, {}, { receiver: b._id.toString(), text: "" }, { receiver: { $ne: 1 }, text: "x" }]) {
      assert.equal((await from.emitWithAck("sendMessage", bad)).success, false);
    }
    sockets.forEach((s) => s.disconnect());
  });
});

describe("items", () => {
  const details = {
    itemName: "Drill", brand: "Bosch", model: "X", year: 2023, category: "Tools", pricePerMonth: "900",
    securityDeposit: "", locationName: "Mohali", description: "A drill",
    location: { type: "Point", coordinates: [76.7, 30.7] },
  };
  const send = (request, user, data = details, files = [PNG]) => {
    request.set(user ? auth(user) : {}).field("itemData", JSON.stringify(data));
    files.forEach((f, i) => request.attach("images", f, { filename: `${i}.png`, contentType: "image/png" }));
    return request;
  };

  it("adds an item for owners only and ignores fields it does not know", async () => {
    const owner = await makeOwner();
    assert.equal((await send(api().post("/api/owner/add-item"), await makeUser())).status, 403);
    const data = { ...details, ratingAverage: 5, owner: "000000000000000000000000" };
    assert.equal((await send(api().post("/api/owner/add-item"), owner, data, [PNG, PNG])).status, 201);
    const item = await Item.findOne();
    assert.equal(item.owner.toString(), owner._id.toString());
    assert.equal(item.ratingAverage, 0);
    assert.equal(item.images.length, 2);
    assert.equal(item.image, "https://img.test/demo/tr:w-1200,f-webp/items/0.png");
  });

  it("refuses files that are not photos, missing photos and missing location", async () => {
    const owner = await makeOwner();
    const add = (...args) => send(api().post("/api/owner/add-item"), owner, ...args);
    assert.equal((await add(details, [Buffer.from("<script>")])).status, 400);
    assert.equal((await add(details, [])).status, 400);
    assert.equal((await add({ ...details, location: undefined })).status, 400);
    assert.equal((await add({ ...details, pricePerMonth: -5 })).status, 400);
    assert.equal((await add(details, [Buffer.concat([PNG, Buffer.alloc(6 * 1024 * 1024)])])).status, 400);
    assert.equal(await Item.countDocuments(), 0);
  });

  it("edits only the owner's own item and keeps only its own photos", async () => {
    const owner = await makeOwner();
    const item = await makeItem(owner);
    const url = `/api/owner/items/${item._id}`;
    const data = { ...details, keepImages: [item.image, "https://evil.test/x.png"] };
    assert.equal((await send(api().put(url), await makeOwner(), data, [])).status, 404);
    assert.equal((await send(api().put(url), owner, data, [PNG])).status, 200);
    const saved = await Item.findById(item._id);
    assert.equal(saved.itemName, "Drill");
    assert.deepEqual(saved.images.length, 2);
    assert.equal(saved.images[0], item.image);
    assert.equal((await send(api().put(url), owner, { ...data, keepImages: [] }, [])).status, 400);
  });

  it("will not delete an item with an active booking", async () => {
    const owner = await makeOwner();
    const [busy, free] = await Promise.all([makeItem(owner), makeItem(owner)]);
    await paidBooking(await makeUser(), busy);
    const remove = (item) => api().post("/api/owner/delete-item").set(auth(owner)).send({ itemId: item._id });
    assert.equal((await remove(busy)).status, 409);
    assert.equal((await remove(free)).status, 200);
    assert.equal((await api().get(`/api/items/${free._id}`)).status, 404);
  });

  it("searches, filters, sorts and pages", async () => {
    const owner = await makeOwner();
    for (let i = 1; i <= 5; i++) await makeItem(owner, { itemName: `Lens ${i}`, pricePerMonth: i * 100 });
    await makeItem(owner, { itemName: "Tent (2+)", category: "Camping", brand: "Q", model: "T", locationName: "Zirakpur" });
    await makeItem(owner, { itemName: "Hidden", isAvailable: false });
    const near = { lat: 30.7, lng: 76.72 };
    const get = async (query) => (await api().get("/api/items").query({ ...near, ...query })).body;

    assert.equal((await get({})).total, 6);
    assert.equal((await get({ search: "lens" })).total, 5);
    assert.equal((await get({ search: "(2+" })).total, 1);
    assert.equal((await get({ category: "Camping" })).total, 1);
    assert.equal((await get({ location: "Zirakpur" })).total, 1);
    assert.equal((await get({ minPrice: 200, maxPrice: 400 })).total, 3);
    assert.equal((await get({ sort: "price_asc" })).items[0].pricePerMonth, 100);
    const page2 = await get({ limit: 4, page: 2 });
    assert.equal(page2.items.length, 2);
    assert.equal(page2.pages, 2);
    assert.equal((await api().get("/api/items?lat=30.7&lng=76.72&category[$ne]=x")).status, 200); // read as an unknown key
    assert.equal((await api().get("/api/items?lat=30.7&lng=76.72&page=0")).status, 400);
    assert.equal((await api().get("/api/items/not-an-id")).status, 400);
  });

  it("lists only items within 10 km, nearest first", async () => {
    const owner = await makeOwner();
    // One degree of latitude is 111.32 km
    const kmNorth = (km) => ({ type: "Point", coordinates: [76.72, 30.7 + km / 111.32] });
    for (const km of [9.9, 10.1, 1, 5]) {
      await makeItem(owner, { itemName: `${km} km`, pricePerMonth: km * 100, location: kmNorth(km) });
    }
    const get = async (query) => {
      const { body } = await api().get("/api/items").query({ lat: 30.7, lng: 76.72, ...query });
      return [body.items.map((item) => item.itemName), body.total, body.pages];
    };
    assert.deepEqual(await get({}), [["1 km", "5 km", "9.9 km"], 3, 1]);
    assert.deepEqual(await get({ search: "km", limit: 2, page: 2 }), [["9.9 km"], 3, 2]);
    assert.deepEqual(await get({ sort: "price_desc" }), [["9.9 km", "5 km", "1 km"], 3, 1]);
    assert.deepEqual(await get({ lat: 28.6, lng: 77.2 }), [[], 0, 0]);
    // Without a place there is no telling what is near
    for (const query of ["", "?lat=30.7", "?lat=91&lng=76.72", "?lat=x&lng=y"]) {
      assert.equal((await api().get(`/api/items${query}`)).status, 400);
    }
  });

  it("finds nearby items and keeps a wishlist", async () => {
    const owner = await makeOwner();
    const near = await makeItem(owner);
    await makeItem(owner, { location: { type: "Point", coordinates: [77.2, 28.6] } });
    const { body } = await api().get("/api/items/nearby?lng=76.72&lat=30.70");
    assert.deepEqual(body.items.map((i) => i._id), [near._id.toString()]);
    assert.equal((await api().get("/api/items/nearby?lng=abc&lat=1")).status, 400);

    const user = await makeUser();
    const path = `/api/user/wishlist/${near._id}`;
    await Promise.all([api().put(path).set(auth(user)), api().put(path).set(auth(user))]);
    const list = async () => (await api().get("/api/user/wishlist").set(auth(user))).body.items.length;
    assert.equal(await list(), 1);
    await api().delete(path).set(auth(user));
    assert.equal(await list(), 0);
  });
});
