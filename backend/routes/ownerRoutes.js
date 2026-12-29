import express from "express";
import {
  addItem,
  changeRoleToOwner,
  deleteItem,
  getDashboardData,
  getOwnerItems,
  toggleItemAvailability,
  updateItem,
} from "../controllers/ownerController.js";
import { protect, requireOwner, requireVerifiedEmail } from "../middleware/auth.js";
import upload, { checkImages } from "../middleware/multer.js";

const ownerRouter = express.Router();

// Login is checked before any upload is read
ownerRouter.use(protect);
ownerRouter.post("/change-role", requireVerifiedEmail, changeRoleToOwner);

ownerRouter.use(requireOwner);
ownerRouter.post("/add-item", upload.array("images", 5), checkImages, addItem);
ownerRouter.put("/items/:id", upload.array("images", 5), checkImages, updateItem);
ownerRouter.get("/items", getOwnerItems);
ownerRouter.post("/toggle-item", toggleItemAvailability);
ownerRouter.post("/delete-item", deleteItem);
ownerRouter.get("/dashboard", getDashboardData);

export default ownerRouter;
