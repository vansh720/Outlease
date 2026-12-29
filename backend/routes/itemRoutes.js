import express from "express";
import { getItem, getItemReviews, listItems, nearbyItems } from "../controllers/itemController.js";

const itemRouter = express.Router();

itemRouter.get("/", listItems);
itemRouter.get("/nearby", nearbyItems);
itemRouter.get("/:id", getItem);
itemRouter.get("/:id/reviews", getItemReviews);

export default itemRouter;
