import { useState } from "react";
import toast from "react-hot-toast";
import { assets } from "../assets/assets";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";
import { PHOTO_TYPES } from "../utils/constants";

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
    <label className={`group relative block cursor-pointer rounded-full overflow-hidden ${className}`}>
      <img
        src={user?.image || assets.user_profile}
        alt="Your profile"
        className={`w-full h-full object-cover ${saving ? "opacity-40" : ""}`}
      />
      <input
        type="file"
        accept={PHOTO_TYPES}
        className="sr-only"
        disabled={saving}
        onChange={upload}
        aria-label="Change profile picture"
      />
      <span className="absolute inset-0 hidden group-hover:flex items-center justify-center bg-black/20">
        <img src={assets.edit_icon} alt="" />
      </span>
    </label>
  );
};

export default AvatarUpload;
