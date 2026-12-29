import bcrypt from "bcrypt";
import crypto from "crypto";
import { uploadImage } from "../configs/imageKit.js";
import { signToken } from "../middleware/auth.js";
import Item from "../models/Item.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { sendEmail } from "../utils/email.js";
import { asEmail, asObjectId, asPassword, asString } from "../utils/validate.js";

const HOUR_MS = 60 * 60 * 1000;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const newToken = () => {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashToken(token) };
};

// New accounts store a lower-case email; older ones may have been saved with capitals
const byEmail = (email) => ({ email: { $in: [email, email.toLowerCase()] } });

const newVerifyToken = async (user) => {
  const { token, hash } = newToken();
  await User.updateOne(
    { _id: user._id },
    { verifyTokenHash: hash, verifyTokenExpires: new Date(Date.now() + 24 * HOUR_MS) },
  );
  return token;
};

const sendVerificationEmail = (user, token) =>
  sendEmail({
    to: user.email,
    subject: "Verify your email",
    heading: "Verify Your Email",
    greeting: user.name,
    intro: "Please confirm that this is your email address. The link works for 24 hours.",
    button: { path: `/verify-email?token=${token}`, label: "Verify Email" },
  });

export const registerUser = async (req, res) => {
  const name = asString(req.body?.name, "Name", { max: 80 });
  const email = asEmail(req.body.email);
  const password = asPassword(req.body.password);

  if (await User.exists(byEmail(email))) throw new AppError(409, "User already exists");
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
  });
  sendVerificationEmail(user, await newVerifyToken(user));
  res.status(201).json({ success: true, token: signToken(user._id) });
};

export const loginUser = async (req, res) => {
  const email = asEmail(req.body?.email);
  const password = asString(req.body.password, "Password", { max: 1000 });
  const user = await User.findOne(byEmail(email)).select("+password");
  // asString trims, so compare against the password exactly as typed
  if (!user || !password || !(await bcrypt.compare(req.body.password, user.password))) {
    throw new AppError(401, "Email or password is incorrect");
  }
  res.json({ success: true, token: signToken(user._id) });
};

export const getUserData = async (req, res) => {
  res.json({ success: true, user: req.user });
};

export const updateUserImage = async (req, res) => {
  if (!req.file) throw new AppError(400, "Please choose a photo");
  const image = await uploadImage(req.file, { folder: "/users", width: 400 });
  await User.updateOne({ _id: req.user._id }, { image });
  res.json({ success: true, message: "Profile picture updated", image });
};

/* ---------- email verification and password reset ---------- */

export const resendVerification = async (req, res) => {
  if (req.user.emailVerified) throw new AppError(400, "Your email is already verified");
  if (!(await sendVerificationEmail(req.user, await newVerifyToken(req.user)))) {
    throw new AppError(502, "The email could not be sent. Please try again later");
  }
  res.json({ success: true, message: "Verification email sent" });
};

export const verifyEmail = async (req, res) => {
  const token = asString(req.body?.token, "Token", { max: 200 });
  const user = await User.findOneAndUpdate(
    { verifyTokenHash: hashToken(token), verifyTokenExpires: { $gt: new Date() } },
    { emailVerified: true, $unset: { verifyTokenHash: 1, verifyTokenExpires: 1 } },
  );
  if (!user) throw new AppError(400, "This link is invalid or has expired");
  res.json({ success: true, message: "Email verified" });
};

export const forgotPassword = async (req, res) => {
  const email = asEmail(req.body?.email);
  const user = await User.findOne(byEmail(email));
  if (user) {
    const { token, hash } = newToken();
    await User.updateOne(
      { _id: user._id },
      { resetTokenHash: hash, resetTokenExpires: new Date(Date.now() + HOUR_MS) },
    );
    // Not awaited: a slower answer would reveal that the account exists
    sendEmail({
      to: user.email,
      subject: "Reset your password",
      heading: "Password Reset",
      greeting: user.name,
      intro: "Use the button below to choose a new password. The link works for 1 hour.",
      button: { path: `/reset-password?token=${token}`, label: "Reset Password" },
      note: "If you did not ask for this, you can ignore this email.",
    });
  }
  res.json({ success: true, message: "If this email has an account, a reset link is on its way" });
};

export const resetPassword = async (req, res) => {
  const token = asString(req.body?.token, "Token", { max: 200 });
  const password = await bcrypt.hash(asPassword(req.body.password), 10);
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() } },
    {
      password,
      // Signs out every device: tokens issued before this moment stop working
      passwordChangedAt: new Date(),
      // The link arrived by email, so the address is proven too
      emailVerified: true,
      $unset: { resetTokenHash: 1, resetTokenExpires: 1 },
    },
  );
  if (!user) throw new AppError(400, "This link is invalid or has expired");
  res.json({ success: true, message: "Password changed. Please log in" });
};

/* ---------- wishlist ---------- */

export const getWishlist = async (req, res) => {
  const items = await Item.find({
    _id: { $in: req.user.wishlist },
    isDeleted: { $ne: true },
    owner: { $ne: null },
  }).populate("owner", "name image");
  res.json({ success: true, items });
};

export const addToWishlist = async (req, res) => {
  const itemId = asObjectId(req.params.itemId, "Item");
  if (!(await Item.exists({ _id: itemId, isDeleted: { $ne: true } }))) {
    throw new AppError(404, "Item not found");
  }
  if (req.user.wishlist.length >= 200) throw new AppError(400, "Your wishlist is full");
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: itemId } });
  res.json({ success: true });
};

export const removeFromWishlist = async (req, res) => {
  const itemId = asObjectId(req.params.itemId, "Item");
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: itemId } });
  res.json({ success: true });
};
