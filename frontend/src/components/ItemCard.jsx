import { Link } from "react-router-dom";
import { usePlace } from "../context/usePlace";
import { distanceKm, formatDistance } from "../utils/distance";
import { formatMoney } from "../utils/format";
import Rating from "./Rating";
import WishlistButton from "./WishlistButton";

const ItemCard = ({ item }) => {
  const { place } = usePlace();
  return (
    <article className="group relative">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-canvas">
        <img
          src={item.image}
          alt={item.itemName}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {/* Above the link that covers the card */}
        <WishlistButton itemId={item._id} className="absolute right-3 top-3 z-10" />
        {!item.isAvailable && (
          <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold">
            Not available
          </span>
        )}
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 text-base leading-snug">
          {/* The ::after layer makes the whole card clickable */}
          <Link
            to={`/item/${item._id}`}
            className="underline-offset-4 after:absolute after:inset-0 after:rounded-2xl group-hover:underline"
          >
            {item.itemName}
          </Link>
        </h3>
        <Rating average={item.ratingAverage} count={item.ratingCount} compact />
      </div>
      <p className="mt-0.5 truncate text-sm text-muted">
        {item.locationName}
        {place && ` · ${formatDistance(distanceKm(place, item))} away`}
      </p>
      <p className="mt-2 tabular-nums">
        <span className="font-semibold">{formatMoney(item.pricePerMonth)}</span>
        <span className="text-sm text-muted"> / month</span>
      </p>
    </article>
  );
};

export default ItemCard;
