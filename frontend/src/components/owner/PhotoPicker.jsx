import { ImagePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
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
      <p className="label mb-2">Photos (up to {MAX_PHOTOS}, the first one is the cover)</p>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo, index) => (
          <div
            key={typeof photo === "string" ? photo : `${photo.name}-${photo.size}-${photo.lastModified}-${index}`}
            className="relative h-24 w-24 overflow-hidden rounded-xl border border-line"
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
              className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/80 text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <label className="flex h-24 w-24 cursor-pointer items-center justify-center rounded-xl border border-dashed border-ink/30 text-muted transition-colors focus-within:ring-2 focus-within:ring-brand-600 hover:border-ink hover:text-ink">
            <ImagePlus className="h-6 w-6" />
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
