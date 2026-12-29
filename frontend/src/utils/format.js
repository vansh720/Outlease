export const formatMoney = (amount) => `₹${Number(amount ?? 0).toLocaleString("en-IN")}`;

// Booking dates are calendar days stored as UTC midnight
export const formatDay = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// Today's date in India plus `offset` days, as YYYY-MM-DD for date inputs
export const indiaDay = (offset = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(Date.now() + offset * 24 * 60 * 60 * 1000),
  );

export const formatMessageTime = (date) => {
  const value = new Date(date);
  const isToday = value.toDateString() === new Date().toDateString();
  const time = value.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return isToday ? time : `${value.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
};
