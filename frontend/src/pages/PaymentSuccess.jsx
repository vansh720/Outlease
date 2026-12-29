import { CheckCircle, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../services/api";

const TEXT = {
  checking: ["Checking your payment", "This takes a moment..."],
  processing: [
    "Payment is still processing",
    "Your booking will appear in My Bookings as soon as the bank confirms it.",
  ],
  cancelled: [
    "Booking could not be kept",
    "These dates were taken or the booking was cancelled. See My Bookings for your refund.",
  ],
  done: ["Payment successful", "Your request has been sent to the owner. We will email you when they answer."],
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PaymentSuccess = () => {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [state, setState] = useState("checking");
  const [error, setError] = useState(sessionId ? "" : "This page needs a payment link.");

  useEffect(() => {
    if (!sessionId) return;
    let isCurrent = true;
    const verify = async () => {
      try {
        for (let attempt = 0; attempt < 5 && isCurrent; attempt++) {
          if (attempt) await wait(2000);
          const { data } = await api.post("/api/booking/verify-payment", { sessionId });
          if (!isCurrent) return;
          if (data.status !== "awaiting_payment") {
            setState(data.status === "cancelled" ? "cancelled" : "done");
            return;
          }
        }
        if (isCurrent) setState("processing");
      } catch (requestError) {
        if (isCurrent) setError(requestError.message);
      }
    };
    verify();
    return () => {
      isCurrent = false;
    };
  }, [sessionId]);

  const failed = Boolean(error) || state === "cancelled";
  const [title, text] = error ? ["We could not check your payment", error] : TEXT[state];

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white p-8 rounded-3xl shadow-lg text-center max-w-md w-full border" aria-live="polite">
        <div className="flex justify-center mb-5 h-12">
          {failed ? (
            <XCircle className="w-12 h-12 text-red-500" />
          ) : state === "done" ? (
            <CheckCircle className="w-12 h-12 text-green-600" />
          ) : (
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
          )}
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
        <p className="text-gray-500">{text}</p>
        {error && (
          <p className="text-gray-500 mt-2">
            If money was taken, your booking will still appear in My Bookings. You will not be charged twice.
          </p>
        )}
        {(error || state !== "checking") && (
          <Link
            to="/my-bookings"
            replace
            className="inline-block mt-6 bg-teal-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-teal-700"
          >
            My Bookings
          </Link>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
