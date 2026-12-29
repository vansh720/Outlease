import { Star } from "lucide-react";
import { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import Avatar from "./Avatar";
import Pager from "./Pager";

const ItemReviews = ({ itemId }) => {
  const [page, setPage] = useState(1);
  const { data } = useFetch(`/api/items/${itemId}/reviews?page=${page}`);
  if (!data) return null;
  return (
    <section>
      <h2 className="mb-5 text-xl">Reviews ({data.total})</h2>
      {data.total === 0 && <p className="text-muted">No reviews yet.</p>}
      <ul className="divide-y divide-line">
        {data.reviews.map((review) => (
          <li key={review._id} className="py-5 first:pt-0">
            <div className="flex items-center gap-3">
              <Avatar user={review.user} className="h-9 w-9 text-sm" />
              <span className="mr-auto font-semibold">{review.user?.name ?? "Former user"}</span>
              <span className="text-sm text-muted">{new Date(review.createdAt).toLocaleDateString("en-IN")}</span>
            </div>
            <div className="my-1.5 flex gap-0.5" role="img" aria-label={`${review.rating} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 ${star <= review.rating ? "fill-current text-ink" : "text-line"}`}
                />
              ))}
            </div>
            <p className="break-words leading-relaxed text-muted">{review.comment}</p>
          </li>
        ))}
      </ul>
      <Pager page={data.page} pages={data.pages} onChange={setPage} />
    </section>
  );
};

export default ItemReviews;
