import express from "express";
import AppError from "../utils/AppError.js";
import { asNumber } from "../utils/validate.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const lat = (key) => asNumber(req.query[key], "Latitude", { min: -90, max: 90 });
  const lng = (key) => asNumber(req.query[key], "Longitude", { min: -180, max: 180 });
  const points = `${lng("startLng")},${lat("startLat")};${lng("endLng")},${lat("endLat")}`;

  let route;
  try {
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${points}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(8000) },
    );
    route = (await response.json()).routes?.[0];
  } catch (error) {
    console.error("Route fetch failed:", error.message);
    throw new AppError(502, "The route could not be loaded");
  }
  if (!route) throw new AppError(404, "No route found");
  res.json({
    success: true,
    coordinates: route.geometry.coordinates,
    distance: route.distance,
    duration: route.duration,
  });
});

export default router;
