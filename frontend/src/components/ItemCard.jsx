import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { formatMoney } from "../utils/format";
import Rating from "./Rating";
import WishlistButton from "./WishlistButton";

const ItemCard = ({ item }) => (
  <article className="relative bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300 group flex flex-col h-full">
    <div className="relative h-52 overflow-hidden">
      <img
        src={item.image}
        alt={item.itemName}
        loading="lazy"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      {/* Above the link that covers the card */}
      <WishlistButton itemId={item._id} className="absolute top-3 right-3 z-10" />
      <div className="absolute bottom-3 left-3 bg-white/90 px-2 py-1 rounded-md text-xs font-semibold text-gray-700 shadow-sm">
        {item.category}
      </div>
    </div>

    <div className="p-5 flex flex-col flex-grow">
      <h3 className="font-bold text-lg text-gray-900 leading-tight line-clamp-2 mb-1">
        {/* The ::after layer makes the whole card clickable */}
        <Link to={`/item/${item._id}`} className="after:absolute after:inset-0">
          {item.itemName}
        </Link>
      </h3>
      <p className="text-sm text-gray-500 mb-2">
        {item.brand} • {item.model}
      </p>
      <Rating average={item.ratingAverage} count={item.ratingCount} />
      <div className="flex items-center gap-1 text-sm text-gray-500 mt-2 mb-4">
        <MapPin className="w-4 h-4 shrink-0" />
        <span className="truncate">{item.locationName}</span>
      </div>

      <div className="mt-auto flex items-center justify-between pt-4 border-t border-gray-100">
        <div>
          <span className="text-xl font-extrabold text-teal-600">{formatMoney(item.pricePerMonth)}</span>
          <span className="text-sm text-gray-500"> / month</span>
        </div>
        <span className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium group-hover:bg-slate-800">
          {item.isAvailable ? "Rent" : "View"}
        </span>
      </div>
    </div>
  </article>
);

export default ItemCard;
