import { Server } from "socket.io";
import { corsOrigin } from "./configs/env.js";
import { sendMessage } from "./controllers/messageController.js";
import { userFromToken } from "./middleware/auth.js";
import { setIo, userRoom } from "./realtime.js";

const MAX_MESSAGES = 20;
const WINDOW_MS = 10 * 1000;

export const attachSocket = (server) => {
  const io = new Server(server, { cors: { origin: corsOrigin }, maxHttpBufferSize: 20000 });
  setIo(io);

  io.use(async (socket, next) => {
    try {
      const user = await userFromToken(socket.handshake.auth?.token);
      if (!user) return next(new Error("unauthorized"));
      socket.data.userId = user._id;
      next();
    } catch (error) {
      console.error("Socket login failed:", error.message);
      next(new Error("unavailable"));
    }
  });

  io.on("connection", (socket) => {
    const { userId } = socket.data;
    socket.join(userRoom(userId));

    let sent = [];
    socket.on("sendMessage", async (data, reply) => {
      const answer = typeof reply === "function" ? reply : () => {};
      const now = Date.now();
      sent = sent.filter((time) => now - time < WINDOW_MS);
      if (sent.length >= MAX_MESSAGES) {
        return answer({ success: false, message: "You are sending messages too quickly" });
      }
      sent.push(now);

      try {
        await sendMessage(userId, data);
        answer({ success: true });
      } catch (error) {
        if (!error.status) console.error("Message failed:", error);
        answer({ success: false, message: error.status ? error.message : "Message was not sent" });
      }
    });
  });

  return io;
};
