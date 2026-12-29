import { Heart } from "lucide-react";
import { useAppContext } from "../context/useAppContext";

const WishlistButton = ({ itemId, className = "" }) => {
  const { user, toggleWishlist } = useAppContext();
  const saved = Boolean(user?.wishlist.includes(itemId));
  return (
    <button
      type="button"
      onClick={() => toggleWishlist(itemId)}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      className={`p-2 bg-white/90 rounded-full shadow-sm transition-colors ${
        saved ? "text-red-500" : "text-gray-500 hover:text-red-500"
      } ${className}`}
    >
      <Heart className={`w-5 h-5 ${saved ? "fill-current" : ""}`} />
    </button>
  );
};

export default WishlistButton;
