const toRadians = (degrees) => (degrees * Math.PI) / 180;

// Straight-line distance in km from a place { lat, lng } to an item
export const distanceKm = (place, item) => {
  const [lng, lat] = item.location.coordinates;
  const a =
    Math.sin(toRadians(lat - place.lat) / 2) ** 2 +
    Math.cos(toRadians(place.lat)) *
      Math.cos(toRadians(lat)) *
      Math.sin(toRadians(lng - place.lng) / 2) ** 2;
  return 2 * 6378.1 * Math.asin(Math.sqrt(a));
};

export const formatDistance = (km) => (km < 1 ? "Under 1 km" : `${km.toFixed(km < 10 ? 1 : 0)} km`);
