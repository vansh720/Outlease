const REQUIRED = ["MONGODB_URI", "JWT_SECRET", "FRONTEND_URL", "STRIPE_SECRET_KEY"];

// Fail at startup instead of on the first request that needs the value
export const assertEnv = () => {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.warn(
      "STRIPE_WEBHOOK_SECRET is not set: a booking is only confirmed if the customer returns to the site after paying.",
    );
  }
};

export const frontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

export const allowedOrigins = () =>
  [frontendUrl(), ...(process.env.CORS_ORIGINS || "").split(",")]
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

export const corsOrigin = (origin, callback) => {
  const isLocalDev =
    process.env.NODE_ENV !== "production" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || "");
  // Requests without an Origin header (Stripe, curl, health checks) are not browser requests
  callback(null, !origin || isLocalDev || allowedOrigins().includes(origin));
};
