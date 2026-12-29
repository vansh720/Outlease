import { Camera } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";
import { PHOTO_TYPES } from "../utils/constants";
import Avatar from "./Avatar";

const AvatarUpload = ({ className }) => {
  const { user, fetchUser } = useAppContext();
  const [saving, setSaving] = useState(false);

  const upload = async (event) => {
    const [file] = event.target.files;
    event.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/api/user/image", formData);
      await fetchUser();
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <label className={`group relative block cursor-pointer overflow-hidden rounded-full focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2 ${className}`}>
      <Avatar user={user} className={`h-full w-full text-xl ${saving ? "opacity-40" : ""}`} />
      <input
        type="file"
        accept={PHOTO_TYPES}
        className="sr-only"
        disabled={saving}
        onChange={upload}
        aria-label="Change profile picture"
      />
      <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
        <Camera className="h-5 w-5" />
      </span>
    </label>
  );
};

export default AvatarUpload;
