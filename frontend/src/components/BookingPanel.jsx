import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";
import { formatMoney, indiaDay } from "../utils/format";

// The server works out price and availability, so what is shown is exactly what is charged
const useQuote = (item, pickupDate, returnDate) => {
  const [result, setResult] = useState({ key: null });
  const key = pickupDate && returnDate ? `${item._id}|${pickupDate}|${returnDate}` : null;

  useEffect(() => {
    if (!key) return;
    let isCurrent = true;
    const load = async () => {
      const [id, from, to] = key.split("|");
      try {
        const { data } = await api.post("/api/booking/quote", { item: id, pickupDate: from, returnDate: to });
        if (isCurrent) setResult({ key, quote: data.quote });
      } catch (error) {
        if (isCurrent) setResult({ key, error: error.message });
      }
    };
    load();
    return () => {
      isCurrent = false;
    };
  }, [key]);

  return result.key === key && key ? result : {};
};

const Row = ({ label, amount, bold }) => (
  <div className={`flex justify-between gap-4 tabular-nums ${bold ? "border-t border-line pt-3 text-base font-semibold" : "text-sm text-muted"}`}>
    <span>{label}</span>
    <span>{formatMoney(amount)}</span>
  </div>
);

const BookingPanel = ({ item }) => {
  const { user, setShowLogin } = useAppContext();
  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const { quote, error } = useQuote(item, pickupDate, returnDate);
  const isOwn = user?._id === item.owner?._id;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!user) {
      setShowLogin(true);
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post("/api/booking/create-checkout", {
        item: item._id,
        pickupDate,
        returnDate,
        pickupLocation,
      });
      window.location.href = data.url;
    } catch (requestError) {
      toast.error(requestError.message);
      setBusy(false);
    }
  };

  const blocked = isOwn
    ? "This is your own item"
    : !item.isAvailable
      ? "Not available right now"
      : quote && !quote.available
        ? "Already booked for these dates"
        : null;

  return (
    <div className="lg:sticky lg:top-24 lg:self-start">
      <form id="book" onSubmit={handleSubmit} className="card scroll-mt-24 p-5 shadow-card sm:p-6">
        <p className="tabular-nums">
          <span className="text-3xl font-semibold tracking-tight">{formatMoney(item.pricePerMonth)}</span>
          <span className="text-muted"> / month</span>
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <label className="label min-w-0">
            Pick-up
            <input
              type="date"
              required
              min={indiaDay()}
              value={pickupDate}
              onChange={(event) => setPickupDate(event.target.value)}
              className="field mt-1.5 px-2.5 font-normal"
            />
          </label>
          <label className="label min-w-0">
            Return
            <input
              type="date"
              required
              min={pickupDate || indiaDay(1)}
              value={returnDate}
              onChange={(event) => setReturnDate(event.target.value)}
              className="field mt-1.5 px-2.5 font-normal"
            />
          </label>
          <label className="label col-span-2">
            Pickup location
            <input
              type="text"
              required
              maxLength={300}
              value={pickupLocation}
              onChange={(event) => setPickupLocation(event.target.value)}
              placeholder="Enter pickup location"
              className="field mt-1.5 font-normal"
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}
        {quote && (
          <div className="mt-5 animate-rise space-y-2.5">
            <Row label={`Rent for ${quote.days} ${quote.days === 1 ? "day" : "days"}`} amount={quote.rent} />
            <Row label="Outlease service fee" amount={quote.serviceFee} />
            {quote.deposit > 0 && <Row label="Refundable deposit" amount={quote.deposit} />}
            <Row label="Total" amount={quote.total} bold />
          </div>
        )}

        <button
          disabled={busy || Boolean(blocked) || Boolean(error)}
          className="btn btn-primary mt-5 h-12 w-full text-base"
        >
          {busy ? "Opening payment..." : (blocked ?? "Pay & Request to Rent")}
        </button>
        <p className="mt-3 text-center text-sm text-muted">
          You pay now. If the owner declines, you get a full refund.
        </p>
      </form>

      <div className="mt-5 flex gap-3 px-1 text-sm leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
        <p>
          Free cancellation until the owner approves. After that, cancel 48 hours before pickup to get
          everything back except the service fee, or later to get half the rent.
          {item.securityDeposit > 0 && " The deposit is returned after the item is returned."}
        </p>
      </div>
    </div>
  );
};

export default BookingPanel;
