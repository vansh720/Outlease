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
    <div className="min-h-[70vh] flex items-center justify-center bg-canvas px-4 py-12">
      <div className="card w-full max-w-md p-8 text-center shadow-card" aria-live="polite">
        <div className="flex justify-center mb-5 h-12">
          {failed ? (
            <XCircle className="h-12 w-12 text-red-600" />
          ) : state === "done" ? (
            <CheckCircle className="h-12 w-12 text-brand-600" />
          ) : (
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-line border-t-brand-600"></div>
          )}
        </div>
        <h1 className="mb-2 text-2xl">{title}</h1>
        <p className="text-muted">{text}</p>
        {error && (
          <p className="text-muted mt-2">
            If money was taken, your booking will still appear in My Bookings. You will not be charged twice.
          </p>
        )}
        {(error || state !== "checking") && (
          <Link
            to="/my-bookings"
            replace
            className="btn btn-primary mt-6"
          >
            My Bookings
          </Link>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
