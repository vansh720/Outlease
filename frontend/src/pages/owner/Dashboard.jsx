import { Link } from "react-router-dom";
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
    ["Total Items", dashboardData.totalItems],
    ["Total Bookings", dashboardData.totalBookings],
    ["Waiting for You", dashboardData.pendingBookings],
    ["Completed", dashboardData.completedBookings],
  ];

  return (
    <div className="max-w-5xl">
      <Title title="Dashboard" subTitle="Your items, bookings, revenue and recent activity" />

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_2fr]">
        <div className="flex flex-col justify-between rounded-2xl bg-brand-900 p-6 text-white">
          <div>
            <h2 className="text-base">Monthly Revenue</h2>
            <p className="mt-0.5 text-sm text-brand-100">Rent from bookings made this month</p>
          </div>
          <div className="mt-8">
            <p className="text-4xl font-semibold tracking-tight tabular-nums">
              {formatMoney(dashboardData.monthlyRevenue)}
            </p>
            <p className="mt-1 text-sm tabular-nums text-brand-100">
              All time: {formatMoney(dashboardData.totalRevenue)}
            </p>
          </div>
        </div>

        <dl className="card grid grid-cols-2 overflow-hidden">
          {cards.map(([title, value], index) => (
            <div
              key={title}
              className={`border-line p-5 sm:p-6 ${index % 2 ? "border-l" : ""} ${index > 1 ? "border-t" : ""}`}
            >
              <dt className="text-sm text-muted">{title}</dt>
              <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="card mt-4">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-lg">Recent Bookings</h2>
          <Link to="/owner/manage-bookings" className="text-link text-sm">
            See all
          </Link>
        </div>
        {dashboardData.recentBookings.length === 0 && (
          <p className="px-6 py-10 text-center text-muted">No bookings yet</p>
        )}
        <ul className="divide-y divide-line">
          {dashboardData.recentBookings.map((booking) => (
            <li key={booking._id} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{booking.item?.itemName ?? "Removed item"}</p>
                <p className="text-sm text-muted">{new Date(booking.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row-reverse sm:items-center sm:gap-6">
                <p className="font-semibold tabular-nums sm:w-20 sm:text-right">
                  {formatMoney(booking.ownerEarning ?? booking.price)}
                </p>
                <StatusBadge status={booking.status} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default Dashboard;
