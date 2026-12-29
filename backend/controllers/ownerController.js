import { uploadImage } from "../configs/imageKit.js";
import Booking from "../models/Booking.js";
import Item from "../models/Item.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { startOfMonthInIndia, todayInIndia } from "../utils/dates.js";
import { asNumber, asObjectId, asString } from "../utils/validate.js";

const MAX_IMAGES = 5;

export const changeRoleToOwner = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { role: "owner" });
  res.json({ success: true, message: "Now you can list items" });
};

// Only these fields are ever taken from the request
const parseItem = (json) => {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    data = null;
  }
  if (!data || typeof data !== "object") throw new AppError(400, "Item details are missing");

  const [lng, lat] = Array.isArray(data.location?.coordinates) ? data.location.coordinates : [];
  if (lng === undefined || lat === undefined) {
    throw new AppError(400, "Please select the item location on the map");
  }
  return {
    fields: {
      itemName: asString(data.itemName, "Item name", { max: 100 }),
      brand: asString(data.brand, "Brand", { max: 100 }),
      model: asString(data.model, "Model", { max: 100 }),
      year: asNumber(data.year, "Year", { min: 1900, max: new Date().getFullYear() + 1, integer: true }),
      category: asString(data.category, "Category", { max: 100 }),
      pricePerMonth: asNumber(data.pricePerMonth, "Monthly price", { min: 1, max: 10000000, integer: true }),
      securityDeposit:
        asNumber(data.securityDeposit, "Security deposit", {
          min: 0,
          max: 10000000,
          integer: true,
          optional: true,
        }) ?? 0,
      locationName: asString(data.locationName, "Location name", { max: 100 }),
      location: {
        type: "Point",
        coordinates: [
          asNumber(lng, "Longitude", { min: -180, max: 180 }),
          asNumber(lat, "Latitude", { min: -90, max: 90 }),
        ],
      },
      description: asString(data.description, "Description", { max: 3000 }),
    },
    keepImages: Array.isArray(data.keepImages) ? data.keepImages : [],
  };
};

const uploadItemImages = (files) =>
  Promise.all(files.map((file) => uploadImage(file, { folder: "/items", width: 1200 })));

const findOwnItem = async (itemId, userId) => {
  const item = await Item.findOne({
    _id: asObjectId(itemId, "Item"),
    owner: userId,
    isDeleted: { $ne: true },
  });
  if (!item) throw new AppError(404, "Item not found");
  return item;
};

export const addItem = async (req, res) => {
  const { fields } = parseItem(req.body?.itemData);
  const files = req.files ?? [];
  if (!files.length) throw new AppError(400, "Please add at least one photo");

  const images = await uploadItemImages(files);
  await Item.create({ ...fields, owner: req.user._id, image: images[0], images });
  res.status(201).json({ success: true, message: "Item added" });
};

export const updateItem = async (req, res) => {
  const item = await findOwnItem(req.params.id, req.user._id);
  const { fields, keepImages } = parseItem(req.body?.itemData);
  const files = req.files ?? [];

  // Keep only photos this item already has, in the order the owner chose
  const current = item.images.length ? [...item.images] : [item.image];
  const kept = [...new Set(keepImages)].filter((url) => current.includes(url));
  if (!kept.length && !files.length) throw new AppError(400, "Please keep or add at least one photo");
  if (kept.length + files.length > MAX_IMAGES) {
    throw new AppError(400, `An item can have at most ${MAX_IMAGES} photos`);
  }

  const images = [...kept, ...(await uploadItemImages(files))];
  item.set({ ...fields, image: images[0], images });
  await item.save();
  res.json({ success: true, message: "Item updated" });
};

export const getOwnerItems = async (req, res) => {
  const items = await Item.find({ owner: req.user._id, isDeleted: { $ne: true } }).sort({ createdAt: -1 });
  res.json({ success: true, items });
};

export const toggleItemAvailability = async (req, res) => {
  const item = await findOwnItem(req.body?.itemId, req.user._id);
  item.isAvailable = !item.isAvailable;
  await item.save();
  res.json({ success: true, message: item.isAvailable ? "Item is now listed" : "Item is now hidden" });
};

export const deleteItem = async (req, res) => {
  const item = await findOwnItem(req.body?.itemId, req.user._id);
  const inUse = await Booking.exists({
    item: item._id,
    $or: [
      { status: { $in: ["pending", "confirmed"] } },
      { status: "awaiting_payment", holdExpiresAt: { $gt: new Date() } },
      { status: "completed", returnDate: { $gt: todayInIndia() } },
    ],
  });
  if (inUse) throw new AppError(409, "This item has active bookings. Finish or cancel them first");
  item.isDeleted = true;
  item.isAvailable = false;
  await item.save();
  res.json({ success: true, message: "Item removed" });
};

export const getDashboardData = async (req, res) => {
  const owner = req.user._id;
  const [totalItems, statusGroups, revenue, recentBookings] = await Promise.all([
    Item.countDocuments({ owner, isDeleted: { $ne: true } }),
    Booking.aggregate([{ $match: { owner } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { owner, status: { $in: ["confirmed", "completed", "cancelled"] } } },
      {
        $project: {
          when: { $ifNull: ["$paidAt", "$createdAt"] },
          // A cancelled booking earns only what a late cancellation left the owner
          earning: {
            $ifNull: ["$ownerEarning", { $cond: [{ $eq: ["$status", "cancelled"] }, 0, "$price"] }],
          },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$earning" },
          month: { $sum: { $cond: [{ $gte: ["$when", startOfMonthInIndia()] }, "$earning", 0] } },
        },
      },
    ]),
    Booking.find({ owner, status: { $nin: ["awaiting_payment", "expired"] } })
      .select("price ownerEarning status createdAt item")
      .populate("item", "itemName image")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const count = Object.fromEntries(statusGroups.map(({ _id, count }) => [_id, count]));
  const { pending = 0, confirmed = 0, completed = 0, cancelled = 0 } = count;
  res.json({
    success: true,
    dashboardData: {
      totalItems,
      totalBookings: pending + confirmed + completed + cancelled,
      pendingBookings: pending,
      confirmedBookings: confirmed,
      completedBookings: completed,
      recentBookings,
      monthlyRevenue: revenue[0]?.month ?? 0,
      totalRevenue: revenue[0]?.total ?? 0,
    },
  });
};
