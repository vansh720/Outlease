import { useCallback, useEffect, useState } from "react";
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import { Link } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import api from "../services/api";
import { formatMoney } from "../utils/format";
import "../utils/leaflet";
import Loading from "./Loading";
import Notice from "./Notice";

const toLatLng = ([lng, lat]) => [lat, lng];

const RentalMap = () => {
  const [userLocation, setUserLocation] = useState(null);
  const [locationFailed, setLocationFailed] = useState(!navigator.geolocation);
  const [route, setRoute] = useState(null);

  const locate = useCallback(() => {
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        setLocationFailed(false);
        setUserLocation([coords.latitude, coords.longitude]);
      },
      () => setLocationFailed(true),
      { timeout: 15000 },
    );
  }, []);
  useEffect(() => {
    locate();
  }, [locate]);

  const { data, error, loading, reload } = useFetch(
    userLocation && `/api/items/nearby?lat=${userLocation[0]}&lng=${userLocation[1]}`,
  );

  const showRoute = async (item) => {
    setRoute(null);
    const [endLat, endLng] = toLatLng(item.location.coordinates);
    try {
      const { data: found } = await api.get("/api/route", {
        params: { startLat: userLocation[0], startLng: userLocation[1], endLat, endLng },
      });
      setRoute({ itemId: item._id, points: found.coordinates.map(toLatLng), ...found });
    } catch {
      // The marker is still useful without directions
    }
  };

  if (!userLocation && locationFailed) {
    return (
      <Notice
        title="Location is off"
        text="Allow location access in your browser to see items near you."
        action="Try again"
        onAction={locate}
      />
    );
  }
  if (!userLocation || loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;

  return (
    <div className="relative z-0 w-full">
      <h1 className="text-center bg-teal-700 text-white font-bold py-2">
        {data.items.length} {data.items.length === 1 ? "item" : "items"} for rent within 10 km
      </h1>
      <MapContainer center={userLocation} zoom={12} style={{ height: "80vh", width: "100%" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <Circle center={userLocation} pathOptions={{ color: "blue", fillOpacity: 0.05 }} radius={10000} />
        <Marker position={userLocation}>
          <Popup>Your Location</Popup>
        </Marker>
        {data.items.map((item) => (
          <Marker
            key={item._id}
            position={toLatLng(item.location.coordinates)}
            eventHandlers={{ click: () => showRoute(item) }}
          >
            <Popup>
              <b>{item.itemName}</b> <br />
              {formatMoney(item.pricePerMonth)}/month <br />
              {item.locationName} <br />
              {route?.itemId === item._id && (
                <>
                  {(route.distance / 1000).toFixed(1)} km, about {Math.round(route.duration / 60)} min by road <br />
                </>
              )}
              <Link to={`/item/${item._id}`}>View item</Link>
            </Popup>
          </Marker>
        ))}
        {route && <Polyline positions={route.points} pathOptions={{ color: "green", weight: 5 }} />}
      </MapContainer>
    </div>
  );
};

export default RentalMap;
