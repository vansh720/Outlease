/*
 * One-time clean-up of data saved by the old version.
 *   npm run migrate              shows what would change
 *   npm run migrate -- --apply   makes the changes
 */
import "dotenv/config";
import mongoose from "mongoose";
import Item from "../models/Item.js";

const apply = process.argv.includes("--apply");

const steps = [
  ["Fix the misspelled city 'Chandigrah'", { locationName: "Chandigrah" }, { locationName: "Chandigarh" }],
  [
    "Mark items deleted by the old version",
    { owner: null, isDeleted: { $ne: true } },
    { isDeleted: true, isAvailable: false },
  ],
];

await mongoose.connect(process.env.MONGODB_URI, { family: 4, autoIndex: false });
try {
  for (const [title, filter, changes] of steps) {
    const count = apply
      ? (await Item.updateMany(filter, changes)).modifiedCount
      : await Item.countDocuments(filter);
    console.log(`${title}: ${count} ${apply ? "changed" : "to change"}`);
  }
  if (!apply) console.log("Nothing was changed. Run again with --apply to make these changes.");
} finally {
  await mongoose.disconnect();
}
