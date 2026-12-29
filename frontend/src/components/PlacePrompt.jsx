import { RADIUS_KM } from "../utils/constants";
import PlaceOptions from "./PlaceOptions";

// Stands in for a list of items until we know what "near" means
const PlacePrompt = () => (
  <div className="card mx-auto w-full max-w-lg p-6 sm:p-8">
    <h2 className="text-2xl">Where are you?</h2>
    <p className="mb-6 mt-1.5 text-muted">
      Outlease shows items within {RADIUS_KM} km, so pickup is always close.
    </p>
    <PlaceOptions />
  </div>
);

export default PlacePrompt;
