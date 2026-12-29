import Item from "../models/Item.js";
import Message from "../models/Messages.js";
import User from "../models/User.js";
import { emitToUser } from "../realtime.js";
import AppError from "../utils/AppError.js";
import { asObjectId, asString } from "../utils/validate.js";

const PAGE_SIZE = 50;

// One conversation, newest page first; `before` is the id of the oldest message already shown
export const getMessages = async (req, res) => {
  const me = req.user._id;
  const otherId = asObjectId(req.params.otherUserId, "User");
  const otherUser = await User.findById(otherId).select("name image");
  if (!otherUser) throw new AppError(404, "User not found");

  const filter = {
    $or: [
      { sender: me, receiver: otherId },
      { sender: otherId, receiver: me },
    ],
  };
  if (req.query.before) filter._id = { $lt: asObjectId(req.query.before, "Message") };

  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(PAGE_SIZE + 1)
    .populate("item", "itemName image");
  const hasMore = messages.length > PAGE_SIZE;
  res.json({
    success: true,
    otherUser,
    messages: messages.slice(0, PAGE_SIZE).reverse(),
    hasMore,
  });
};

export const getConversations = async (req, res) => {
  const me = req.user._id;
  const conversations = await Message.aggregate([
    { $match: { $or: [{ sender: me }, { receiver: me }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ["$sender", me] }, "$receiver", "$sender"] },
        lastMessage: { $first: "$text" },
        createdAt: { $first: "$createdAt" },
        items: { $push: "$item" },
      },
    },
    { $sort: { createdAt: -1 } },
    { $limit: 100 },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
    // $push skips messages without an item, so the first entry is the latest item discussed
    { $set: { itemId: { $first: "$items" } } },
    { $lookup: { from: "items", localField: "itemId", foreignField: "_id", as: "item" } },
    {
      $project: {
        _id: 0,
        user: { _id: "$user._id", name: "$user.name", image: "$user.image" },
        lastMessage: 1,
        createdAt: 1,
        itemName: { $first: "$item.itemName" },
      },
    },
  ]);
  res.json({ success: true, conversations });
};

// `sender` comes from the verified login, never from the message itself
export const sendMessage = async (sender, data) => {
  const receiver = asObjectId(data?.receiver, "Receiver");
  const text = asString(data.text, "Message", { max: 2000 });
  if (sender.toString() === receiver) throw new AppError(400, "You cannot message yourself");
  if (!(await User.exists({ _id: receiver }))) throw new AppError(404, "User not found");

  let item;
  if (data.item) {
    item = asObjectId(data.item, "Item");
    if (!(await Item.exists({ _id: item }))) throw new AppError(404, "Item not found");
  }
  const message = await Message.create({ sender, receiver, text, item });
  await message.populate("item", "itemName image");
  emitToUser(receiver, "receiveMessage", message);
  emitToUser(sender, "receiveMessage", message);
  return message;
};
