const STYLES = {
  pending: ["Waiting for approval", "text-yellow-700 bg-yellow-100"],
  confirmed: ["Confirmed", "text-blue-700 bg-blue-100"],
  completed: ["Completed", "text-green-700 bg-green-100"],
  cancelled: ["Cancelled", "text-red-700 bg-red-100"],
};

const StatusBadge = ({ status }) => {
  const [label, style] = STYLES[status] ?? [status, "text-gray-700 bg-gray-100"];
  return (
    <span className={`inline-block whitespace-nowrap px-3 py-1 rounded-full text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
};

export default StatusBadge;
