import L from "leaflet";
import { useState } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import { Link } from "react-router-dom";
import { usePlace } from "../context/usePlace";
import { useFetch } from "../hooks/useFetch";
import api from "../services/api";
import { RADIUS_KM } from "../utils/constants";
import { formatMoney } from "../utils/format";
import "../utils/leaflet";
import Loading from "./Loading";
import Notice from "./Notice";
import PlaceButton from "./PlaceButton";
import PlacePrompt from "./PlacePrompt";

const BRAND = "#0f6e65"; // brand-600; Leaflet takes colours, not class names
const toLatLng = ([lng, lat]) => [lat, lng];
const priceIcon = (item) =>
  L.divIcon({
    className: "",
    iconSize: [0, 0],
    html: `<span class="price-pin">${formatMoney(item.pricePerMonth)}</span>`,
  });

const ItemMap = ({ place, items }) => {
  const center = [place.lat, place.lng];
  const [route, setRoute] = useState(null);

  const showRoute = async (item) => {
    setRoute(null);
    const [endLat, endLng] = toLatLng(item.location.coordinates);
    try {
      const { data: found } = await api.get("/api/route", {
        params: { startLat: place.lat, startLng: place.lng, endLat, endLng },
      });
      setRoute({ itemId: item._id, points: found.coordinates.map(toLatLng), ...found });
    } catch {
      // The marker is still useful without directions
    }
  };

  return (
    <MapContainer center={center} zoom={12} className="relative z-0 h-[calc(100dvh-170px)] min-h-[24rem] w-full">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <Circle
        center={center}
        radius={RADIUS_KM * 1000}
        pathOptions={{ color: BRAND, weight: 1.5, fillOpacity: 0.05 }}
      />
      <CircleMarker center={center} radius={8} pathOptions={{ color: "#fff", weight: 3, fillColor: BRAND, fillOpacity: 1 }}>
        <Popup>{place.isGps ? "Your location" : place.name}</Popup>
      </CircleMarker>
      {items.map((item) => (
        <Marker
          key={item._id}
          position={toLatLng(item.location.coordinates)}
          icon={priceIcon(item)}
          alt={item.itemName}
          title={item.itemName}
          eventHandlers={{ click: () => showRoute(item) }}
        >
          <Popup offset={[0, -8]}>
            <div className="w-48 font-sans">
              <img src={item.image} alt="" className="h-28 w-full rounded-lg object-cover" />
              <strong className="mt-2 block text-sm font-semibold">{item.itemName}</strong>
              <span className="block text-sm">{formatMoney(item.pricePerMonth)} / month</span>
              {route?.itemId === item._id && (
                <span className="block text-sm text-muted">
                  {(route.distance / 1000).toFixed(1)} km, about {Math.round(route.duration / 60)} min by road
                </span>
              )}
              <Link to={`/item/${item._id}`} className="mt-1 inline-block py-1 text-sm font-semibold">
                View item
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
      {route && <Polyline positions={route.points} pathOptions={{ color: BRAND, weight: 5 }} />}
    </MapContainer>
  );
};

const RentalMap = () => {
  const { place } = usePlace();
  const { data, error, loading, reload } = useFetch(
    place && `/api/items/nearby?lat=${place.lat}&lng=${place.lng}`,
  );

  if (!place) {
    return (
      <div className="min-h-[70vh] bg-canvas px-4 py-16">
        <PlacePrompt />
      </div>
    );
  }
  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;
  return (
    <>
      <div className="page flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-5">
        <h1 className="text-xl sm:text-2xl">
          {data.items.length} {data.items.length === 1 ? "item" : "items"} for rent
        </h1>
        <PlaceButton className="min-h-[40px] text-sm font-medium" />
      </div>
      {/* The key draws the map again around a new place */}
      <ItemMap key={`${place.lat},${place.lng}`} place={place} items={data.items} />
    </>
  );
};

export default RentalMap;
