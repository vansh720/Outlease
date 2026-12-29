import express from "express";
import { getConversations, getMessages } from "../controllers/messageController.js";
import { protect } from "../middleware/auth.js";

const messageRouter = express.Router();

messageRouter.use(protect);
messageRouter.get("/conversations", getConversations);
messageRouter.get("/:otherUserId", getMessages);

export default messageRouter;
