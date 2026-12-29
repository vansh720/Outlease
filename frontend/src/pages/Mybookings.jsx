import { CalendarDays, MapPin } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import Pager from "../components/Pager";
import ReviewForm from "../components/ReviewForm";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";
import { useSocketEvent } from "../hooks/useSocketEvent";
import api from "../services/api";
import { formatDay, formatMoney } from "../utils/format";

const refundNote = ({ refundAmount, refundStatus, status }) => {
  if (!refundAmount) return null;
  const what = status === "completed" ? "Deposit" : "Refund";
  return refundStatus === "succeeded"
    ? `${what} of ${formatMoney(refundAmount)} sent to your card`
    : `${what} of ${formatMoney(refundAmount)} is being processed`;
};

const BookingCard = ({ booking, onChange }) => {
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const { item } = booking;

  const cancel = async () => {
    const refund = formatMoney(booking.cancelRefund);
    if (!window.confirm(`Cancel this booking? You will get ${refund} back.`)) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/api/booking/${booking._id}/cancel`);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
      onChange();
    }
  };

  return (
    <li className="card p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row">
        <div className="flex gap-4 min-w-0">
          <img
            src={item?.image}
            alt=""
            className="h-20 w-20 shrink-0 rounded-xl bg-canvas object-cover sm:h-24 sm:w-32"
          />
          <div className="min-w-0">
            <h2 className="text-lg leading-snug">
              {item ? (
                <Link to={`/item/${item._id}`} className="underline-offset-4 hover:underline">
                  {item.itemName}
                </Link>
              ) : (
                "Item no longer listed"
              )}
            </h2>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-muted">
              <MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{booking.pickupLocation}</span>
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted">
              <CalendarDays className="h-4 w-4 shrink-0" />
              {formatDay(booking.pickupDate)} → {formatDay(booking.returnDate)}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
          <StatusBadge status={booking.status} />
          <p className="text-lg font-semibold tabular-nums">
            {formatMoney(booking.totalAmount ?? booking.price)}
          </p>
          {booking.deposit > 0 && (
            <p className="text-sm text-muted">includes {formatMoney(booking.deposit)} deposit</p>
          )}
        </div>
      </div>

      {booking.cancelReason && <p className="mt-4 text-sm text-muted">{booking.cancelReason}</p>}
      {refundNote(booking) && <p className="mt-2 text-sm font-medium text-brand-700">{refundNote(booking)}</p>}

      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
        <Link to={`/chat/${booking.owner}${item ? `?item=${item._id}` : ""}`} className="btn btn-secondary btn-sm">
          Message owner
        </Link>
        {booking.canCancel && (
          <button onClick={cancel} disabled={busy} className="btn btn-danger btn-sm">
            {busy ? "Cancelling..." : "Cancel booking"}
          </button>
        )}
        {booking.canReview && !reviewing && (
          <button onClick={() => setReviewing(true)} className="btn btn-primary btn-sm">
            Write a review
          </button>
        )}
      </div>
      {booking.canReview && reviewing && <ReviewForm bookingId={booking._id} onDone={onChange} />}
    </li>
  );
};

const MyBookings = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(`/api/booking/user?page=${page}`);
  useSocketEvent("bookingUpdate", reload);

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;
  return (
    <div className="min-h-screen bg-canvas px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <h1 className="page-title mb-8">My Bookings</h1>
        {data.bookings.length === 0 ? (
          <Notice title="No bookings yet" action="Browse items" onAction={() => navigate("/all-items")} />
        ) : (
          <ul className="space-y-4">
            {data.bookings.map((booking) => (
              <BookingCard key={booking._id} booking={booking} onChange={reload} />
            ))}
          </ul>
        )}
        <Pager page={data.page} pages={data.pages} onChange={setPage} />
      </div>
    </div>
  );
};

export default MyBookings;
