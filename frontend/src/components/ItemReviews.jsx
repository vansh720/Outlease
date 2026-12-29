import { Star } from "lucide-react";
import { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import Pager from "./Pager";

const ItemReviews = ({ itemId }) => {
  const [page, setPage] = useState(1);
  const { data } = useFetch(`/api/items/${itemId}/reviews?page=${page}`);
  if (!data) return null;
  return (
    <section>
      <h2 className="text-xl font-bold text-gray-900 mb-3">Reviews ({data.total})</h2>
      {data.total === 0 && <p className="text-gray-500">No reviews yet.</p>}
      <ul className="space-y-4">
        {data.reviews.map((review) => (
          <li key={review._id} className="border-b border-gray-100 pb-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-900">{review.user?.name ?? "Former user"}</span>
              <span className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString("en-IN")}</span>
            </div>
            <div className="flex my-1" role="img" aria-label={`${review.rating} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${star <= review.rating ? "text-amber-500 fill-current" : "text-gray-300"}`}
                />
              ))}
            </div>
            <p className="text-gray-600 break-words">{review.comment}</p>
          </li>
        ))}
      </ul>
      <Pager page={data.page} pages={data.pages} onChange={setPage} />
    </section>
  );
};

export default ItemReviews;
