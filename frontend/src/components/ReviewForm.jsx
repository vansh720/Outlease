import { Star } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";

const ReviewForm = ({ bookingId, onDone }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rating) {
      toast.error("Please choose a star rating");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post(`/api/booking/${bookingId}/review`, { rating, comment });
      toast.success(data.message);
      onDone();
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-line pt-5">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
            aria-pressed={star === rating}
          >
            <Star className={`w-7 h-7 ${star <= rating ? "fill-current text-ink" : "text-line"}`} />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={1000}
        rows={3}
        aria-label="Your review"
        placeholder="How was the item? (optional)"
        className="field"
      />
      <button
        disabled={busy}
        className="btn btn-primary btn-sm"
      >
        {busy ? "Sending..." : "Send review"}
      </button>
    </form>
  );
};

export default ReviewForm;
