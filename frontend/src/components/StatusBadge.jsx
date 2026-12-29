const STYLES = {
  pending: ["Waiting for approval", "bg-amber-50 text-amber-800"],
  confirmed: ["Confirmed", "bg-brand-50 text-brand-700"],
  completed: ["Completed", "bg-canvas text-ink"],
  cancelled: ["Cancelled", "bg-red-50 text-red-700"],
};

const StatusBadge = ({ status }) => {
  const [label, style] = STYLES[status] ?? [status, "bg-canvas text-ink"];
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
};

export default StatusBadge;
