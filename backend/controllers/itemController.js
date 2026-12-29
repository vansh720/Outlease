import Item from "../models/Item.js";
import Review from "../models/Review.js";
import AppError from "../utils/AppError.js";
import { asNumber, asObjectId, asPage, asString, escapeRegex } from "../utils/validate.js";

const LISTED = { isAvailable: true, isDeleted: { $ne: true }, owner: { $ne: null } };

// People only see items they can go and pick up
const RADIUS_METRES = 10000;
const EARTH_RADIUS_METRES = 6378100; // the value MongoDB uses

const asPoint = (query) => [
  asNumber(query.lng, "Longitude", { min: -180, max: 180 }),
  asNumber(query.lat, "Latitude", { min: -90, max: 90 }),
];
const within = (point) => ({
  $geoWithin: { $centerSphere: [point, RADIUS_METRES / EARTH_RADIUS_METRES] },
});
// Finds the same items as `within`, nearest first. MongoDB cannot count with it.
const nearestTo = (point) => ({
  $nearSphere: { $geometry: { type: "Point", coordinates: point }, $maxDistance: RADIUS_METRES },
});

const SORTS = {
  latest: { createdAt: -1, _id: -1 },
  price_asc: { pricePerMonth: 1, _id: 1 },
  price_desc: { pricePerMonth: -1, _id: 1 },
  rating: { ratingAverage: -1, ratingCount: -1, _id: 1 },
};

export const listItems = async (req, res) => {
  const { query } = req;
  const { page, limit, skip } = asPage(query);
  const point = asPoint(query);
  const filter = { ...LISTED, location: within(point) };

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

  const sort = Object.hasOwn(SORTS, query.sort ?? "") ? SORTS[query.sort] : null;
  const found = sort ? Item.find(filter).sort(sort) : Item.find({ ...filter, location: nearestTo(point) });
  const [items, total] = await Promise.all([
    found
      .populate("owner", "name image")
      .skip(skip)
      .limit(limit),
    Item.countDocuments(filter),
  ]);
  res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
};

// For the map, which shows everything in the circle at once
export const nearbyItems = async (req, res) => {
  const items = await Item.find({ ...LISTED, location: nearestTo(asPoint(req.query)) }).limit(100);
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
