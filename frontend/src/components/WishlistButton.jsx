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
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-card transition-colors ${
        saved ? "text-red-600" : "text-ink hover:text-red-600"
      } ${className}`}
    >
      <Heart className={`h-[18px] w-[18px] ${saved ? "fill-current" : ""}`} />
    </button>
  );
};

export default WishlistButton;
