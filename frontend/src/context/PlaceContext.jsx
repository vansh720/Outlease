import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { PlaceContext } from "./usePlace";

const STORAGE_KEY = "place";

const readPlace = () => {
  try {
    const place = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(place?.lat) && Number.isFinite(place?.lng) && place.name ? place : null;
  } catch {
    return null;
  }
};
// About 100 m: enough for a 10 km circle without keeping anyone's exact address
const round = (degrees) => Math.round(degrees * 1000) / 1000;

const toPlace = ({ coords }) => ({
  name: "you",
  lat: round(coords.latitude),
  lng: round(coords.longitude),
  isGps: true,
});

const askBrowser = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) reject(new Error("unsupported"));
    else navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 15000, maximumAge: 60000 });
  });

/*
 * The place that "within 10 km" is measured from: { name, lat, lng, isGps }.
 * It is null until the visitor shares their location or picks a city.
 */
export const PlaceProvider = ({ children }) => {
  const [place, setPlace] = useState(readPlace);
  const [locating, setLocating] = useState(false);
  const [showPlaces, setShowPlaces] = useState(false);

  const choosePlace = useCallback((next) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setPlace(next);
    setShowPlaces(false);
  }, []);

  const locateMe = useCallback(async () => {
    setLocating(true);
    try {
      choosePlace(toPlace(await askBrowser()));
    } catch {
      toast.error("We could not get your location. Allow it in your browser, or pick a city");
    } finally {
      setLocating(false);
    }
  }, [choosePlace]);

  // Follow people who already allowed location, without asking anyone who has not
  useEffect(() => {
    const pickedCity = () => readPlace()?.isGps === false;
    if (pickedCity()) return;
    const refresh = async () => {
      const permission = await navigator.permissions?.query({ name: "geolocation" });
      if (permission?.state !== "granted") return;
      const position = await askBrowser();
      if (!pickedCity()) choosePlace(toPlace(position));
    };
    refresh().catch(() => {}); // the saved place, or the picker, still works
  }, [choosePlace]);

  const value = useMemo(
    () => ({ place, choosePlace, locateMe, locating, showPlaces, setShowPlaces }),
    [place, choosePlace, locateMe, locating, showPlaces],
  );
  return <PlaceContext.Provider value={value}>{children}</PlaceContext.Provider>;
};
