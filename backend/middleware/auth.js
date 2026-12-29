import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

export const signToken = (userId) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });

// Used by both the REST API and the chat socket. Returns null for any token that is not valid.
export const userFromToken = async (token) => {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  // Tokens from before expiry was added are a bare id string and never expire, so they are refused
  if (typeof payload !== "object" || !payload.id || !payload.exp) return null;

  const user = await User.findById(payload.id);
  if (!user) return null;
  const changedAt = user.passwordChangedAt && Math.floor(user.passwordChangedAt.getTime() / 1000);
  if (changedAt && payload.iat < changedAt) return null;
  return user;
};

export const protect = async (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  const user = token && (await userFromToken(token));
  if (!user) throw new AppError(401, "Please log in to continue");
  req.user = user;
  next();
};

export const requireOwner = (req, res, next) => {
  if (req.user.role !== "owner") throw new AppError(403, "Only owners can do this");
  next();
};

// Off by default, because accounts from before email verification existed are unverified
export const requireVerifiedEmail = (req, res, next) => {
  if (process.env.REQUIRE_EMAIL_VERIFICATION === "true" && !req.user.emailVerified) {
    throw new AppError(403, "Please verify your email first");
  }
  next();
};
