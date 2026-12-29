import { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import Loading from "../../components/Loading";
import Notice from "../../components/Notice";
import Title from "../../components/owner/Title";
import Pager from "../../components/Pager";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";
import { useSocketEvent } from "../../hooks/useSocketEvent";
import api from "../../services/api";
import { formatDay, formatMoney } from "../../utils/format";

// [new status, button label, question to confirm, button style]
const actionsFor = ({ status, hasStarted, deposit }) => {
  const red = "btn-danger";
  const primary = "btn-primary";
  if (status === "pending") {
    return [
      ["confirmed", "Approve", null, primary],
      ["cancelled", "Decline", "Decline this request? The customer gets a full refund.", red],
    ];
  }
  if (status === "confirmed" && hasStarted) {
    const question = deposit
      ? `Has the item come back in good condition? The ${formatMoney(deposit)} deposit will be returned.`
      : "Has the item come back?";
    return [["completed", "Mark as returned", question, primary]];
  }
  if (status === "confirmed") {
    return [["cancelled", "Cancel", "Cancel this booking? The customer gets a full refund.", red]];
  }
  return [];
};

const ManageBookings = () => {
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const { data, error, loading, reload } = useFetch(`/api/booking/owner?page=${page}`);
  useSocketEvent("bookingUpdate", reload);

  const changeStatus = async (bookingId, status, question) => {
    if (question && !window.confirm(question)) return;
    setBusyId(bookingId);
    try {
      const response = await api.post("/api/booking/change-status", { bookingId, status });
      toast.success(response.data.message);
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setBusyId(null);
      reload();
    }
  };

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;
  return (
    <div className="max-w-5xl">
      <Title title="Manage Bookings" subTitle="Approve or decline requests, and close rentals when items come back" />
      {data.bookings.length === 0 ? (
        <Notice title="No bookings yet" />
      ) : (
        <ul className="card mt-8 divide-y divide-line text-sm text-muted">
          {data.bookings.map((booking) => (
            <li key={booking._id} className="flex flex-wrap items-center gap-x-6 gap-y-4 p-4 sm:p-5">
              <div className="flex min-w-[15rem] flex-1 items-center gap-4">
                <img
                  src={booking.item?.image}
                  alt=""
                  className="h-16 w-20 shrink-0 rounded-xl bg-canvas object-cover"
                />
                <div>
                  <p className="text-base font-semibold text-ink">{booking.item?.itemName ?? "Removed item"}</p>
                  <p>
                    {formatDay(booking.pickupDate)} to {formatDay(booking.returnDate)}
                  </p>
                  <p className="break-words">Pickup: {booking.pickupLocation}</p>
                </div>
              </div>
              <div className="w-32">
                <p className="font-medium text-ink">{booking.user?.name ?? "Former user"}</p>
                {booking.user && (
                  <Link
                    to={`/chat/${booking.user._id}${booking.item ? `?item=${booking.item._id}` : ""}`}
                    className="text-link"
                  >
                    Message
                  </Link>
                )}
              </div>
              <div className="w-40">
                <p className="mb-1.5 text-base font-semibold tabular-nums text-ink">{formatMoney(booking.ownerEarning ?? booking.price)}</p>
                <StatusBadge status={booking.status} />
              </div>
              <div className="flex gap-2 empty:hidden lg:w-44 lg:justify-end lg:empty:flex">
                {actionsFor(booking).map(([status, label, question, style]) => (
                  <button
                    key={status}
                    disabled={busyId === booking._id}
                    onClick={() => changeStatus(booking._id, status, question)}
                    className={`btn btn-sm ${style}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager page={data.page} pages={data.pages} onChange={setPage} />
    </div>
  );
};

export default ManageBookings;
