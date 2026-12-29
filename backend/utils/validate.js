import mongoose from "mongoose";
import AppError from "./AppError.js";

const isMissing = (value) => value === undefined || value === null || value === "";

// Rejecting non-strings also stops query objects such as {"$ne": null} reaching MongoDB
export const asString = (value, field, { min = 1, max = 200, optional = false } = {}) => {
  if (optional && isMissing(value)) return undefined;
  if (typeof value !== "string") throw new AppError(400, `${field} is required`);
  const text = value.trim();
  if (!text && min > 0) throw new AppError(400, `${field} is required`);
  if (text.length < min) throw new AppError(400, `${field} must be at least ${min} characters`);
  if (text.length > max) throw new AppError(400, `${field} must be at most ${max} characters`);
  return text;
};

export const asNumber = (
  value,
  field,
  { min = -Infinity, max = Infinity, integer = false, optional = false } = {},
) => {
  if (optional && isMissing(value)) return undefined;
  const number = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number)) {
    throw new AppError(400, `${field} must be a number`);
  }
  if (integer && !Number.isInteger(number)) throw new AppError(400, `${field} must be a whole number`);
  if (number < min) throw new AppError(400, `${field} must be at least ${min}`);
  if (number > max) throw new AppError(400, `${field} must be at most ${max}`);
  return number;
};

export const asObjectId = (value, field) => {
  if (typeof value !== "string" || !mongoose.isObjectIdOrHexString(value)) {
    throw new AppError(400, `${field} is not valid`);
  }
  return value;
};

export const asEmail = (value) => {
  const email = asString(value, "Email", { max: 254 });
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) throw new AppError(400, "Email is not valid");
  return email;
};

// bcrypt only uses the first 72 bytes, so longer passwords would be silently cut
export const asPassword = (value) => {
  if (typeof value !== "string" || value.length < 8) {
    throw new AppError(400, "Password must be at least 8 characters");
  }
  if (Buffer.byteLength(value) > 72) throw new AppError(400, "Password is too long");
  return value;
};

export const asPage = (query, defaultLimit = 12) => {
  const page = asNumber(query.page, "Page", { min: 1, max: 10000, integer: true, optional: true }) ?? 1;
  const limit =
    asNumber(query.limit, "Limit", { min: 1, max: 50, integer: true, optional: true }) ?? defaultLimit;
  return { page, limit, skip: (page - 1) * limit };
};

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
