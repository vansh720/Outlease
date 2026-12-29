import { useCallback } from "react";
import { usePlace } from "../context/usePlace";
import { RADIUS_KM } from "../utils/constants";
import Dialog from "./Dialog";
import PlaceOptions from "./PlaceOptions";

const PlaceDialog = () => {
  const { setShowPlaces } = usePlace();
  const close = useCallback(() => setShowPlaces(false), [setShowPlaces]);
  return (
    <Dialog
      title="Where do you want to rent?"
      subtitle={`You will see items up to ${RADIUS_KM} km from here.`}
      onClose={close}
    >
      <PlaceOptions />
    </Dialog>
  );
};

export default PlaceDialog;
