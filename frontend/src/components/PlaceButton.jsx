import { ChevronDown, MapPin } from "lucide-react";
import { usePlace } from "../context/usePlace";
import { RADIUS_KM } from "../utils/constants";

// Shows the chosen place and opens the picker
const PlaceButton = ({ className = "", short = false }) => {
  const { place, setShowPlaces } = usePlace();
  const shortLabel = place?.isGps ? "Near you" : (place?.name ?? "Location");
  const label = place ? `Within ${RADIUS_KM} km of ${place.name}` : "Choose your location";
  return (
    <button type="button" onClick={() => setShowPlaces(true)} aria-label={label} className={`flex min-w-0 items-center gap-2 ${className}`}>
      <MapPin className="h-4 w-4 shrink-0 text-brand-600" />
      <span className="truncate">{short ? shortLabel : label}</span>
      <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
    </button>
  );
};

export default PlaceButton;
