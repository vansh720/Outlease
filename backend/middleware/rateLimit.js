import { rateLimit } from "express-rate-limit";

const limiter = (envKey, fallback, minutes, options = {}) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: () => Number(process.env[envKey] || fallback),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests. Please try again later" },
    ...options,
  });

export const apiLimiter = limiter("API_RATE_LIMIT", 600, 15);
// Only failed logins count, so people sharing an address do not lock each other out
export const loginLimiter = limiter("LOGIN_RATE_LIMIT", 10, 15, { skipSuccessfulRequests: true });
// For anything that creates an account or sends an email
export const emailLimiter = limiter("EMAIL_RATE_LIMIT", 10, 60);
