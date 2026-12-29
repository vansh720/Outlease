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
  const red = "border border-red-300 text-red-600 hover:bg-red-50";
  const teal = "bg-teal-600 text-white hover:bg-teal-700";
  if (status === "pending") {
    return [
      ["confirmed", "Approve", null, teal],
      ["cancelled", "Decline", "Decline this request? The customer gets a full refund.", red],
    ];
  }
  if (status === "confirmed" && hasStarted) {
    const question = deposit
      ? `Has the item come back in good condition? The ${formatMoney(deposit)} deposit will be returned.`
      : "Has the item come back?";
    return [["completed", "Mark as returned", question, teal]];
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
    <div className="px-4 py-10 md:px-10">
      <Title title="Manage Bookings" subTitle="Approve or decline requests, and close rentals when items come back" />
      {data.bookings.length === 0 ? (
        <Notice title="No bookings yet" />
      ) : (
        <ul className="max-w-4xl rounded-md border border-borderColor divide-y mt-6 text-sm text-gray-500">
          {data.bookings.map((booking) => (
            <li key={booking._id} className="p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-3 flex-1 min-w-[13rem]">
                <img
                  src={booking.item?.image}
                  alt=""
                  className="h-12 w-12 rounded-md object-cover bg-gray-100 shrink-0"
                />
                <div>
                  <p className="font-medium text-gray-800">{booking.item?.itemName ?? "Removed item"}</p>
                  <p>
                    {formatDay(booking.pickupDate)} to {formatDay(booking.returnDate)}
                  </p>
                  <p className="break-words">Pickup: {booking.pickupLocation}</p>
                </div>
              </div>
              <div className="min-w-[9rem]">
                <p className="font-medium text-gray-800">{booking.user?.name ?? "Former user"}</p>
                {booking.user && (
                  <Link
                    to={`/chat/${booking.user._id}${booking.item ? `?item=${booking.item._id}` : ""}`}
                    className="text-teal-600 hover:underline"
                  >
                    Message
                  </Link>
                )}
              </div>
              <div>
                <p className="font-semibold text-gray-800">{formatMoney(booking.ownerEarning ?? booking.price)}</p>
                <StatusBadge status={booking.status} />
              </div>
              <div className="flex gap-2">
                {actionsFor(booking).map(([status, label, question, style]) => (
                  <button
                    key={status}
                    disabled={busyId === booking._id}
                    onClick={() => changeStatus(booking._id, status, question)}
                    className={`px-3 py-1.5 rounded-md font-semibold disabled:opacity-50 ${style}`}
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
