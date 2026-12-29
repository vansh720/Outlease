import { useState } from "react";
import toast from "react-hot-toast";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import { CATEGORIES, LOCATIONS } from "../../utils/constants";
import "../../utils/leaflet";
import PhotoPicker from "./PhotoPicker";

const inputStyle = "w-full px-3 py-2 mt-1 border rounded-md text-gray-900 bg-white";
const DEFAULT_CENTER = [30.7046, 76.7179];

const MapClickHandler = ({ onPick }) => {
  useMapEvents({ click: ({ latlng }) => onPick([latlng.lat, latlng.lng]) });
  return null;
};

const Input = ({ label, ...props }) => (
  <label className="block">
    {label}
    <input required className={inputStyle} {...props} />
  </label>
);

// Keeps a saved value selectable even if it is no longer in the list
const Select = ({ label, options, defaultValue = "", ...props }) => (
  <label className="block">
    {label}
    <select required className={inputStyle} defaultValue={defaultValue} {...props}>
      <option value="">Select</option>
      {[...new Set([...options, defaultValue].filter(Boolean))].map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  </label>
);

// Used to add (no `item`) and to edit. onSave receives FormData and may throw to report a problem.
const ItemForm = ({ item, submitLabel, onSave }) => {
  const [photos, setPhotos] = useState(() => (item ? (item.images.length ? item.images : [item.image]) : []));
  const [position, setPosition] = useState(() =>
    item ? [item.location.coordinates[1], item.location.coordinates[0]] : null,
  );
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!photos.length) {
      toast.error("Please add at least one photo");
      return;
    }
    if (!position) {
      toast.error("Please select the item location on the map");
      return;
    }

    const itemData = {
      ...Object.fromEntries(new FormData(event.currentTarget)),
      location: { type: "Point", coordinates: [position[1], position[0]] }, // [lng, lat]
      keepImages: photos.filter((photo) => typeof photo === "string"),
    };
    const formData = new FormData();
    formData.append("itemData", JSON.stringify(itemData));
    photos.filter((photo) => typeof photo !== "string").forEach((file) => formData.append("images", file));

    setBusy(true);
    try {
      await onSave(formData);
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 text-gray-500 text-sm my-6 max-w-xl">
      <PhotoPicker photos={photos} onChange={setPhotos} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Input label="Item Name" name="itemName" maxLength={100} defaultValue={item?.itemName} />
        <Input label="Brand" name="brand" maxLength={100} defaultValue={item?.brand} />
        <Input label="Model" name="model" maxLength={100} defaultValue={item?.model} />
        <Input
          label="Year"
          name="year"
          type="number"
          min={1900}
          max={new Date().getFullYear() + 1}
          defaultValue={item?.year}
        />
        <Input label="Monthly Price (₹)" name="pricePerMonth" type="number" min={1} defaultValue={item?.pricePerMonth} />
        <Input
          label="Security Deposit (₹)"
          name="securityDeposit"
          type="number"
          min={0}
          required={false}
          placeholder="Optional"
          defaultValue={item?.securityDeposit || ""}
        />
        <Select label="Category" name="category" options={CATEGORIES} defaultValue={item?.category} />
        <Select label="City" name="locationName" options={LOCATIONS} defaultValue={item?.locationName} />
      </div>

      <div>
        <p className="mb-2">Click the map to set the item location</p>
        <MapContainer
          center={position ?? DEFAULT_CENTER}
          zoom={13}
          className="relative z-0"
          style={{ height: "300px", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          <MapClickHandler onPick={setPosition} />
          {position && <Marker position={position} />}
        </MapContainer>
      </div>

      <label className="block">
        Description
        <textarea
          name="description"
          rows={5}
          required
          maxLength={3000}
          className={inputStyle}
          defaultValue={item?.description}
          placeholder="Condition, what is included, rules..."
        />
      </label>

      <button
        disabled={busy}
        className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-md w-max disabled:opacity-60"
      >
        {busy ? "Saving..." : submitLabel}
      </button>
    </form>
  );
};

export default ItemForm;
