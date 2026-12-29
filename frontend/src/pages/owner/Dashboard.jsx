import { assets } from "../../assets/assets";
import Loading from "../../components/Loading";
import Notice from "../../components/Notice";
import Title from "../../components/owner/Title";
import StatusBadge from "../../components/StatusBadge";
import { useFetch } from "../../hooks/useFetch";
import { useSocketEvent } from "../../hooks/useSocketEvent";
import { formatMoney } from "../../utils/format";

const Dashboard = () => {
  const { data, error, loading, reload } = useFetch("/api/owner/dashboard");
  // The server says when something changes, so there is no need to keep asking
  useSocketEvent("bookingUpdate", reload);

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;
  const { dashboardData } = data;
  const cards = [
    ["Total Items", dashboardData.totalItems, assets.carIconColored],
    ["Total Bookings", dashboardData.totalBookings, assets.listIconColored],
    ["Waiting for You", dashboardData.pendingBookings, assets.cautionIconColored],
    ["Completed", dashboardData.completedBookings, assets.listIconColored],
  ];

  return (
    <div className="px-4 pt-10 md:px-10">
      <Title title="Dashboard" subTitle="Your items, bookings, revenue and recent activity" />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 my-8 max-w-4xl">
        {cards.map(([title, value, icon]) => (
          <div
            key={title}
            className="flex gap-2 items-center justify-between p-4 rounded-md border border-borderColor"
          >
            <div>
              <h2 className="text-xs text-gray-500">{title}</h2>
              <p className="text-lg font-semibold">{value}</p>
            </div>
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100">
              <img src={icon} alt="" className="h-4 w-4" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-6 mb-8 w-full">
        <div className="p-4 md:p-6 border border-borderColor rounded-md max-w-lg w-full">
          <h2 className="text-lg font-medium">Recent Bookings</h2>
          <p className="text-gray-500">Latest customer bookings</p>
          {dashboardData.recentBookings.length === 0 && (
            <p className="text-sm text-gray-400 mt-4">No bookings yet</p>
          )}
          {dashboardData.recentBookings.map((booking) => (
            <div key={booking._id} className="mt-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate">{booking.item?.itemName ?? "Removed item"}</p>
                <p className="text-sm text-gray-500">{new Date(booking.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <p className="text-sm text-gray-500">{formatMoney(booking.ownerEarning ?? booking.price)}</p>
                <StatusBadge status={booking.status} />
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 md:p-6 mb-6 border border-borderColor rounded-md w-full md:max-w-xs">
          <h2 className="text-lg font-medium">Monthly Revenue</h2>
          <p className="text-gray-500">Rent from bookings made this month</p>
          <p className="text-3xl mt-6 font-semibold text-teal-600">{formatMoney(dashboardData.monthlyRevenue)}</p>
          <p className="text-sm text-gray-500 mt-2">All time: {formatMoney(dashboardData.totalRevenue)}</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
