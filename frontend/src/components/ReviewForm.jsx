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
    <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t space-y-3">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
            aria-pressed={star === rating}
          >
            <Star className={`w-7 h-7 ${star <= rating ? "text-amber-500 fill-current" : "text-gray-300"}`} />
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
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      <button
        disabled={busy}
        className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 disabled:opacity-60"
      >
        {busy ? "Sending..." : "Send review"}
      </button>
    </form>
  );
};

export default ReviewForm;
