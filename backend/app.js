import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsOrigin } from "./configs/env.js";
import { stripeWebhook } from "./controllers/bookingController.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import bookingRouter from "./routes/bookingRoutes.js";
import itemRouter from "./routes/itemRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import ownerRouter from "./routes/ownerRoutes.js";
import routeRouter from "./routes/route.js";
import supportRouter from "./routes/supportRoutes.js";
import userRouter from "./routes/userRoutes.js";

const app = express();

// Behind one hosting proxy, this makes req.ip the visitor's address, which rate limits rely on
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: corsOrigin }));

app.get("/", (req, res) => res.send("Server is running"));

// Before express.json(): the Stripe signature covers the exact bytes that were sent
app.post("/api/booking/webhook", express.raw({ type: "application/json" }), stripeWebhook);

app.use("/api", apiLimiter);
app.use(express.json({ limit: "100kb" }));
app.use("/api/user", userRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/items", itemRouter);
app.use("/api/booking", bookingRouter);
app.use("/api/messages", messageRouter);
app.use("/api/route", routeRouter);
app.use("/api/support", supportRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
