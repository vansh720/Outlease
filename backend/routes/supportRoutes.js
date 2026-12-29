import express from "express";
import { sendSupportMessage } from "../controllers/supportController.js";
import { emailLimiter } from "../middleware/rateLimit.js";

const supportRouter = express.Router();

supportRouter.post("/", emailLimiter, sendSupportMessage);

export default supportRouter;
