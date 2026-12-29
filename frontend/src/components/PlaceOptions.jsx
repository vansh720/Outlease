import { LocateFixed } from "lucide-react";
import { usePlace } from "../context/usePlace";
import { CITIES } from "../utils/constants";

const PlaceOptions = () => {
  const { place, choosePlace, locateMe, locating } = usePlace();
  return (
    <div>
      <button type="button" onClick={locateMe} disabled={locating} className="btn btn-primary w-full">
        <LocateFixed className="h-4 w-4" />
        {locating ? "Finding you..." : "Use my location"}
      </button>
      <p className="mb-3 mt-6 text-sm text-muted">Or pick a city</p>
      <div className="flex flex-wrap gap-2">
        {CITIES.map((city) => (
          <button
            key={city.name}
            type="button"
            aria-pressed={!place?.isGps && place?.name === city.name}
            onClick={() => choosePlace({ ...city, isGps: false })}
            className="chip"
          >
            {city.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default PlaceOptions;
