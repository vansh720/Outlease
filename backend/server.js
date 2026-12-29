import "dotenv/config";
import http from "http";
import app from "./app.js";
import connectDB from "./configs/db.js";
import { assertEnv } from "./configs/env.js";
import { runBookingMaintenance } from "./services/bookingService.js";
import { attachSocket } from "./socket.js";

assertEnv();
await connectDB();

const server = http.createServer(app);
attachSocket(server);

const maintain = () =>
  runBookingMaintenance().catch((error) => console.error("Booking maintenance failed:", error.message));
maintain();
setInterval(maintain, 15 * 60 * 1000).unref();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
