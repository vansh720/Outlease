/*
 * Adds sample items, so the site has something to show while you develop or demo it.
 *   npm run seed                                shows what would be added
 *   npm run seed -- --owner=you@example.com     adds them to that account
 *   npm run seed -- --remove                    removes them again
 * Running it twice does not add anything twice, or undo edits made to the items.
 */
import "dotenv/config";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Item from "../models/Item.js";
import User from "../models/User.js";

const CITIES = {
  Mohali: [76.7179, 30.7046],
  Chandigarh: [76.7794, 30.7333],
  Panchkula: [76.8606, 30.6942],
  Zirakpur: [76.8173, 30.6425],
};

// [name, brand, model, year, category, monthly price, deposit, city, Unsplash photo, description]
const ROWS = [
  ["Mirrorless Camera with 3 Lenses", "Sony", "Alpha", 2021, "Photography", 7500, 10000, "Chandigarh", "1516035069371-29a1b244cc32", "Mirrorless camera body with three lenses. Good for travel, portraits and events."],
  ["DSLR Camera Kit", "Canon", "EOS", 2019, "Photography", 4500, 6000, "Mohali", "1520390138845-fd2d229dd553", "Easy to use DSLR with a zoom lens. A good first camera for weddings and trips."],
  ["Zoom Lens f/1.8", "Sigma", "Art", 2020, "Photography", 3000, 5000, "Panchkula", "1617005082133-548c4dd27f35", "Sharp, bright zoom lens for video and low light. Check that the mount fits your camera."],
  ["Camera Drone", "DJI", "Phantom", 2020, "Photography", 9000, 15000, "Zirakpur", "1473968512647-3e447244af8f", "Camera drone for aerial photos and video. Follow local flying rules and permissions."],
  ["Laptop for Work and Study", "Apple", "MacBook Pro", 2019, "Electronics", 4000, 10000, "Chandigarh", "1496181133206-80ce9b88a853", "Reliable laptop for office work, classes and light editing."],
  ["PlayStation 5", "Sony", "PS5", 2022, "Electronics", 4500, 8000, "Mohali", "1606813907291-d86efa9b94db", "Game console for weekends and parties. Ask about controllers and games in chat."],
  ["Portable Bluetooth Speaker", "JBL", "Flip", 2022, "Electronics", 900, 1500, "Zirakpur", "1608043152269-423dbba4e7e1", "Loud, compact speaker for house parties and picnics."],
  ["Smart LED TV", "Generic", "Smart TV", 2021, "Electronics", 2500, 5000, "Panchkula", "1593359677879-a4bb92f829d1", "Smart TV with streaming apps. Good for a rented flat or a match screening."],
  ["Green 3-Seater Sofa", "Generic", "3-Seater", 2021, "Furniture", 1800, 3000, "Mohali", "1555041469-a586c61ea9bc", "Comfortable fabric sofa in clean condition. Pickup needs a small truck."],
  ["Work Desk with Chair", "Generic", "Home Office", 2022, "Furniture", 1500, 2000, "Chandigarh", "1518455027359-f3f8164ba6bd", "Spacious desk and office chair for working from home. Computer is not included."],
  ["Fabric Accent Chair", "Generic", "Swivel", 2021, "Furniture", 600, 1000, "Panchkula", "1580480055273-228ff5388ef8", "Simple beige chair for a study or living room."],
  ["Queen Bed with Mattress", "Generic", "Queen", 2020, "Furniture", 2200, 4000, "Zirakpur", "1505693416388-ac5ce068fe85", "Padded queen bed with mattress and bench. Ideal for a furnished rental."],
  ["Coffee Maker and Grinder Set", "Generic", "Drip", 2022, "Cooking appliances", 1200, 2000, "Chandigarh", "1570222094114-d054a817e56b", "Filter coffee machine with a grinder, for homes and small offices."],
  ["Countertop Toaster Oven", "Black+Decker", "Toaster Oven", 2020, "Cooking appliances", 800, 1500, "Mohali", "1574269909862-7e1d70bb8078", "Countertop oven for baking, grilling and toasting."],
  ["Camping Tent", "Generic", "3-Person", 2022, "Camping", 1200, 1500, "Panchkula", "1504280390367-361c6d9f38f4", "Roomy tent for hill trips. Please return it dry and clean."],
  ["Travel Backpack", "Generic", "Daypack", 2023, "Camping", 400, 500, "Zirakpur", "1553062407-98eeb64c6a62", "Sturdy backpack for day hikes and short trips."],
  ["Sports Motorcycle", "Yamaha", "YZF-R6", 2020, "Vehicle", 18000, 25000, "Chandigarh", "1609630875171-b1321377ee65", "Sports bike for experienced riders. Valid licence and helmet required."],
  ["Electric Motorcycle", "Harley-Davidson", "LiveWire", 2021, "Vehicle", 20000, 25000, "Mohali", "1558981403-c5f9899a28bc", "Quiet, quick electric motorcycle. Valid licence and helmet required."],
  ["City Bicycle", "Generic", "Single Speed", 2021, "Vehicle", 900, 1500, "Panchkula", "1485965120184-e220f721d03e", "Light bicycle for daily rides and exercise."],
  ["Cordless Drill", "Milwaukee", "M18", 2022, "Tools", 1000, 2000, "Zirakpur", "1504148455328-c376907d081c", "Powerful cordless drill for home repairs and furniture assembly."],
  ["Home Repair Tool Set", "Generic", "Hand Tools", 2021, "Tools", 500, 800, "Mohali", "1581783898377-1c85bf937427", "Basic hand tools for small jobs around the house."],
  ["Banquet Tables and Chairs", "Generic", "Event Set", 2020, "Party Supplies", 12000, 10000, "Zirakpur", "1519167758481-83f550bb49b3", "Round tables and chairs for receptions and parties. Share your guest count in chat."],
];

// Fixed ids are what make the script safe to run again
const idFor = (index) => new mongoose.Types.ObjectId(`5eed${String(index + 1).padStart(20, "0")}`);
const ids = ROWS.map((_, index) => idFor(index));

const toItem = ([itemName, brand, model, year, category, price, deposit, city, photo, description], index) => {
  const image = `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=1200&q=75`;
  const [lng, lat] = CITIES[city];
  // Spread the items a little so their map markers do not cover each other
  const spread = (step) => (((index * step) % 9) - 4) * 0.004;
  return {
    itemName,
    brand,
    model,
    year,
    category,
    pricePerMonth: price,
    securityDeposit: deposit,
    locationName: city,
    location: { type: "Point", coordinates: [lng + spread(2), lat + spread(5)] },
    image,
    images: [image],
    description,
  };
};

const argument = (name) =>
  process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3).trim();

const add = async (email) => {
  const owner = await User.findOne({ email: { $in: [email, email.toLowerCase()] } });
  if (!owner) throw new Error(`No account uses ${email}. Register on the site first.`);
  if (owner.role !== "owner") await User.updateOne({ _id: owner._id }, { role: "owner" });

  let added = 0;
  for (const [index, row] of ROWS.entries()) {
    const item = new Item({ _id: ids[index], owner: owner._id, ...toItem(row, index) });
    await item.validate();
    const { _id, ...fields } = item.toObject();
    const result = await Item.updateOne({ _id }, { $setOnInsert: fields }, { upsert: true });
    added += result.upsertedCount;
  }
  console.log(`${added} items added for ${owner.name}, ${ROWS.length - added} were already there.`);
};

const remove = async () => {
  const booked = await Booking.distinct("item", { item: { $in: ids } });
  const { deletedCount } = await Item.deleteMany({ _id: { $in: ids, $nin: booked } });
  console.log(`${deletedCount} sample items removed, ${booked.length} kept because they have bookings.`);
};

const email = argument("owner");
const removing = process.argv.includes("--remove");
if (!email && !removing) {
  console.table(ROWS.map(([name, , , , category, price, , city]) => ({ name, category, price, city })));
  console.log("Nothing was changed. Add them with: npm run seed -- --owner=<email of your account>");
} else {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { family: 4, autoIndex: false, serverSelectionTimeoutMS: 10000 });
    await (removing ? remove() : add(email));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
