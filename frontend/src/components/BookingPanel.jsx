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
  <div className={`flex justify-between ${bold ? "font-bold text-lg text-gray-900" : "text-gray-600"}`}>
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
    <div className="lg:sticky lg:top-24">
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 border shadow-lg">
        <div className="mb-6">
          <span className="text-3xl font-extrabold text-teal-600">{formatMoney(item.pricePerMonth)}</span>
          <span className="text-gray-500 font-medium"> / Month</span>
        </div>

        <div className="border border-gray-300 rounded-xl overflow-hidden mb-6">
          <div className="flex border-b border-gray-300">
            <label className="p-3 border-r w-1/2 bg-gray-50 text-xs font-bold">
              Pick-up
              <input
                type="date"
                required
                min={indiaDay()}
                value={pickupDate}
                onChange={(event) => setPickupDate(event.target.value)}
                className="w-full bg-transparent outline-none text-base font-normal"
              />
            </label>
            <label className="p-3 w-1/2 bg-gray-50 text-xs font-bold">
              Return
              <input
                type="date"
                required
                min={pickupDate || indiaDay(1)}
                value={returnDate}
                onChange={(event) => setReturnDate(event.target.value)}
                className="w-full bg-transparent outline-none text-base font-normal"
              />
            </label>
          </div>
          <label className="block p-3 text-xs font-bold">
            Pickup Location
            <input
              type="text"
              required
              maxLength={300}
              value={pickupLocation}
              onChange={(event) => setPickupLocation(event.target.value)}
              placeholder="Enter pickup location"
              className="w-full outline-none mt-1 text-base font-normal"
            />
          </label>
        </div>

        <button
          disabled={busy || Boolean(blocked) || Boolean(error)}
          className="w-full bg-teal-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-teal-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          {busy ? "Opening payment..." : (blocked ?? "Pay & Request to Rent")}
        </button>
        <p className="text-center text-sm text-gray-500 mt-3">
          You pay now. If the owner declines, you get a full refund.
        </p>

        {error && <p className="text-center text-sm text-red-600 mt-4">{error}</p>}
        {quote && (
          <div className="space-y-3 mt-6 pt-6 border-t">
            <Row label={`Rent for ${quote.days} ${quote.days === 1 ? "day" : "days"}`} amount={quote.rent} />
            <Row label="Outlease service fee" amount={quote.serviceFee} />
            {quote.deposit > 0 && <Row label="Refundable deposit" amount={quote.deposit} />}
            <Row label="Total" amount={quote.total} bold />
          </div>
        )}
      </form>

      <div className="mt-6 flex gap-3 bg-teal-50 p-4 rounded-xl text-sm">
        <ShieldCheck className="w-6 h-6 text-teal-600 shrink-0" />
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
