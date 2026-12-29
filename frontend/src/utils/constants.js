export const CATEGORIES = [
  "Cooking appliances",
  "Furniture",
  "Electronics",
  "Photography",
  "Camping",
  "Vehicle",
  "Tools",
  "Party Supplies",
];

// Where each city's 10 km circle is centred when someone picks a city instead of using GPS
export const CITIES = [
  { name: "Mohali", lat: 30.7046, lng: 76.7179 },
  { name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
  { name: "Panchkula", lat: 30.6942, lng: 76.8606 },
  { name: "Zirakpur", lat: 30.6425, lng: 76.8173 },
];
export const LOCATIONS = CITIES.map((city) => city.name);
export const RADIUS_KM = 10; // the limit itself is applied by the server

export const MAX_PHOTOS = 5;
export const MAX_PHOTO_MB = 5;
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
