import Item from "../models/Item.js";
import Review from "../models/Review.js";
import AppError from "../utils/AppError.js";
import { asNumber, asObjectId, asPage, asString, escapeRegex } from "../utils/validate.js";

const LISTED = { isAvailable: true, isDeleted: { $ne: true }, owner: { $ne: null } };

const SORTS = {
  latest: { createdAt: -1, _id: -1 },
  price_asc: { pricePerMonth: 1, _id: 1 },
  price_desc: { pricePerMonth: -1, _id: 1 },
  rating: { ratingAverage: -1, ratingCount: -1, _id: 1 },
};

export const listItems = async (req, res) => {
  const { query } = req;
  const { page, limit, skip } = asPage(query);
  const filter = { ...LISTED };

  const search = asString(query.search, "Search", { max: 100, optional: true });
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = ["itemName", "brand", "model", "category"].map((field) => ({ [field]: pattern }));
  }
  const category = asString(query.category, "Category", { max: 100, optional: true });
  if (category) filter.category = category;
  const location = asString(query.location, "Location", { max: 100, optional: true });
  if (location) filter.locationName = location;

  const minPrice = asNumber(query.minPrice, "Minimum price", { min: 0, optional: true });
  const maxPrice = asNumber(query.maxPrice, "Maximum price", { min: 0, optional: true });
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerMonth = {
      ...(minPrice !== undefined && { $gte: minPrice }),
      ...(maxPrice !== undefined && { $lte: maxPrice }),
    };
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate("owner", "name image")
      .sort(Object.hasOwn(SORTS, query.sort ?? "") ? SORTS[query.sort] : SORTS.latest)
      .skip(skip)
      .limit(limit),
    Item.countDocuments(filter),
  ]);
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
};

export const nearbyItems = async (req, res) => {
  const lng = asNumber(req.query.lng, "Longitude", { min: -180, max: 180 });
  const lat = asNumber(req.query.lat, "Latitude", { min: -90, max: 90 });
  const items = await Item.find({
    ...LISTED,
    location: {
      $near: { $geometry: { type: "Point", coordinates: [lng, lat] }, $maxDistance: 10000 },
    },
  }).limit(100);
  res.json({ success: true, items });
};

// Unlisted items stay readable because past bookings link to them; deleted ones do not
export const getItem = async (req, res) => {
  const item = await Item.findOne({
    _id: asObjectId(req.params.id, "Item"),
    isDeleted: { $ne: true },
    owner: { $ne: null },
  }).populate("owner", "name image");
  if (!item) throw new AppError(404, "Item not found");
  res.json({ success: true, item });
};

export const getItemReviews = async (req, res) => {
  const { limit, skip, page } = asPage(req.query, 5);
  const filter = { item: asObjectId(req.params.id, "Item") };
  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .select("rating comment createdAt user")
      .populate("user", "name image")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);
  res.json({ success: true, reviews, total, page, pages: Math.ceil(total / limit) });
};
