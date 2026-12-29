import { Star } from "lucide-react";

const Rating = ({ average, count }) =>
  count > 0 ? (
    <span className="flex items-center gap-1 text-sm text-amber-500 font-medium">
      <Star className="w-4 h-4 fill-current" /> {average.toFixed(1)}
      <span className="text-gray-400 font-normal">
        ({count} {count === 1 ? "review" : "reviews"})
      </span>
    </span>
  ) : (
    <span className="text-sm text-gray-400">No reviews yet</span>
  );

export default Rating;
