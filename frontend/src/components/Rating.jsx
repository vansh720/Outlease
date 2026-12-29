import { Star } from "lucide-react";

const Rating = ({ average, count, compact = false }) => {
  if (!count) return compact ? null : <span className="text-sm text-muted">No reviews yet</span>;
  const reviews = `${count} ${count === 1 ? "review" : "reviews"}`;
  return (
    <span className="flex shrink-0 items-center gap-1 text-sm font-medium tabular-nums" title={reviews}>
      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" /> {average.toFixed(1)}
      {!compact && <span className="font-normal text-muted">({reviews})</span>}
    </span>
  );
};

export default Rating;
