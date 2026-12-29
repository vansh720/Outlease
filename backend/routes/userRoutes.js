import express from "express";
import {
  addToWishlist,
  forgotPassword,
  getUserData,
  getWishlist,
  loginUser,
  registerUser,
  removeFromWishlist,
  resendVerification,
  resetPassword,
  updateUserImage,
  verifyEmail,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import upload, { checkImages } from "../middleware/multer.js";
import { emailLimiter, loginLimiter } from "../middleware/rateLimit.js";

const userRouter = express.Router();

userRouter.post("/register", emailLimiter, registerUser);
userRouter.post("/login", loginLimiter, loginUser);
userRouter.post("/forgot-password", emailLimiter, forgotPassword);
userRouter.post("/reset-password", loginLimiter, resetPassword);
userRouter.post("/verify-email", loginLimiter, verifyEmail);

userRouter.use(protect);
userRouter.get("/data", getUserData);
userRouter.post("/resend-verification", emailLimiter, resendVerification);
userRouter.post("/image", upload.single("image"), checkImages, updateUserImage);
userRouter.get("/wishlist", getWishlist);
userRouter.put("/wishlist/:itemId", addToWishlist);
userRouter.delete("/wishlist/:itemId", removeFromWishlist);

export default userRouter;
