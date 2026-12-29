import { DAY_MS, startOfDayInIndia } from "./dates.js";

export const LATE_CANCEL_HOURS = 48;

const serviceFeePercent = () => Number(process.env.SERVICE_FEE_PERCENT ?? 10);

// All amounts are whole rupees
export const calculatePrice = (item, start, end) => {
  const days = Math.round((end - start) / DAY_MS);
  const rent = Math.max(1, Math.round((item.pricePerMonth / 30) * days));
  const serviceFee = Math.round((rent * serviceFeePercent()) / 100);
  const deposit = item.securityDeposit || 0;
  return { days, rent, serviceFee, deposit, total: rent + serviceFee + deposit };
};

/*
 * What a customer gets back if they cancel now:
 * - before the owner approves: everything
 * - approved, 48+ hours before pickup: everything except the service fee
 * - approved, under 48 hours: half the rent and the full deposit
 * - after the pickup day has begun: cannot be cancelled online
 */
export const cancellationTerms = (booking, now = new Date()) => {
  const { status, price, deposit = 0, totalAmount = price } = booking;
  if (status === "pending") return { allowed: true, refundAmount: totalAmount, ownerEarning: 0 };
  if (status !== "confirmed") return { allowed: false, refundAmount: 0, ownerEarning: 0 };

  const hoursLeft = (startOfDayInIndia(booking.pickupDate) - now) / (60 * 60 * 1000);
  if (hoursLeft <= 0) return { allowed: false, refundAmount: 0, ownerEarning: 0 };
  if (hoursLeft >= LATE_CANCEL_HOURS) {
    return { allowed: true, refundAmount: price + deposit, ownerEarning: 0 };
  }
  const refundedRent = Math.round(price / 2);
  return { allowed: true, refundAmount: refundedRent + deposit, ownerEarning: price - refundedRent };
};
