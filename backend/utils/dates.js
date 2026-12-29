import AppError from "./AppError.js";

export const DAY_MS = 24 * 60 * 60 * 1000;

// Booking dates are calendar days in India, stored as midnight UTC of that day
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export const todayInIndia = (now = new Date()) =>
  new Date(Math.floor((now.getTime() + IST_OFFSET_MS) / DAY_MS) * DAY_MS);

// The real moment a stored calendar day begins in India
export const startOfDayInIndia = (day) => new Date(day.getTime() - IST_OFFSET_MS);

export const startOfMonthInIndia = (now = new Date()) => {
  const today = todayInIndia(now);
  return startOfDayInIndia(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
};

const parseDay = (value, field) => {
  const match = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = match ? new Date(`${value}T00:00:00.000Z`) : null;
  // The round trip rejects impossible days such as 2026-02-31
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(400, `${field} is not a valid date`);
  }
  return date;
};

export const parseBookingDates = (pickupDate, returnDate) => {
  const start = parseDay(pickupDate, "Pickup date");
  const end = parseDay(returnDate, "Return date");
  const today = todayInIndia();
  if (start < today) throw new AppError(400, "Pickup date cannot be in the past");
  if (end <= start) throw new AppError(400, "Return date must be after the pickup date");
  if (end - today > 365 * DAY_MS) throw new AppError(400, "Bookings can be made up to one year ahead");
  return { start, end };
};
