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
    <li className="bg-white rounded-2xl p-5 shadow-sm border">
      <div className="flex justify-between gap-4 flex-col sm:flex-row">
        <div className="flex gap-4 min-w-0">
          <img
            src={item?.image}
            alt=""
            className="w-20 h-20 rounded-xl object-cover border bg-gray-100 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="font-bold text-lg text-gray-900">
              {item ? (
                <Link to={`/item/${item._id}`} className="hover:text-teal-600">
                  {item.itemName}
                </Link>
              ) : (
                "Item no longer listed"
              )}
            </h2>
            <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
              <MapPin className="w-4 h-4 shrink-0" /> <span className="truncate">{booking.pickupLocation}</span>
            </p>
            <p className="flex items-center gap-2 mt-2 text-sm text-gray-600">
              <CalendarDays className="w-4 h-4 shrink-0" />
              {formatDay(booking.pickupDate)} → {formatDay(booking.returnDate)}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
          <StatusBadge status={booking.status} />
          <p className="text-lg font-bold text-gray-900">
            {formatMoney(booking.totalAmount ?? booking.price)}
          </p>
          {booking.deposit > 0 && (
            <p className="text-xs text-gray-500">includes {formatMoney(booking.deposit)} deposit</p>
          )}
        </div>
      </div>

      {booking.cancelReason && <p className="text-sm text-gray-500 mt-3">{booking.cancelReason}</p>}
      {refundNote(booking) && <p className="text-sm text-green-700 mt-2">{refundNote(booking)}</p>}

      <div className="flex gap-4 mt-3 text-sm font-semibold">
        <Link to={`/chat/${booking.owner}${item ? `?item=${item._id}` : ""}`} className="text-teal-600 hover:underline">
          Message owner
        </Link>
        {booking.canCancel && (
          <button onClick={cancel} disabled={busy} className="text-red-600 hover:underline disabled:opacity-50">
            {busy ? "Cancelling..." : "Cancel booking"}
          </button>
        )}
        {booking.canReview && !reviewing && (
          <button onClick={() => setReviewing(true)} className="text-amber-600 hover:underline">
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
    <div className="bg-gray-50 min-h-screen py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-900">My Bookings</h1>
        {data.bookings.length === 0 ? (
          <Notice title="No bookings yet" action="Browse items" onAction={() => navigate("/all-items")} />
        ) : (
          <ul className="space-y-6">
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
