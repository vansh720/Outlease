import { X } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { assets } from "../../assets/assets";
import { MAX_PHOTO_MB, MAX_PHOTOS, PHOTO_TYPES } from "../../utils/constants";

const FilePreview = ({ file }) => {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setUrl(reader.result);
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  return url ? <img src={url} alt="" className="w-full h-full object-cover" /> : null;
};

// photos: a mix of URLs that are already saved and newly chosen File objects
const PhotoPicker = ({ photos, onChange }) => {
  const addFiles = (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    const small = files.filter((file) => file.size <= MAX_PHOTO_MB * 1024 * 1024);
    if (small.length < files.length) toast.error(`Each photo must be under ${MAX_PHOTO_MB} MB`);
    if (photos.length + small.length > MAX_PHOTOS) toast.error(`You can add at most ${MAX_PHOTOS} photos`);
    onChange([...photos, ...small].slice(0, MAX_PHOTOS));
  };

  return (
    <div>
      <p className="mb-2">Photos (up to {MAX_PHOTOS}, the first one is the cover)</p>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo, index) => (
          <div
            key={typeof photo === "string" ? photo : `${photo.name}-${photo.size}-${photo.lastModified}-${index}`}
            className="relative w-20 h-20 rounded-md overflow-hidden border"
          >
            {typeof photo === "string" ? (
              <img src={photo} alt="" className="w-full h-full object-cover" />
            ) : (
              <FilePreview file={photo} />
            )}
            <button
              type="button"
              aria-label={`Remove photo ${index + 1}`}
              onClick={() => onChange(photos.filter((_, other) => other !== index))}
              className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <label className="w-20 h-20 rounded-md border border-dashed flex items-center justify-center cursor-pointer hover:bg-gray-50 focus-within:ring-2 focus-within:ring-teal-500">
            <img src={assets.upload_icon} alt="" className="h-10" />
            <input
              type="file"
              accept={PHOTO_TYPES}
              multiple
              className="sr-only"
              onChange={addFiles}
              aria-label="Add photos"
            />
          </label>
        )}
      </div>
    </div>
  );
};

export default PhotoPicker;
