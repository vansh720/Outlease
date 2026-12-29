import { X } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";

const VerifyEmailBanner = () => {
  const { user } = useAppContext();
  const [hidden, setHidden] = useState(false);
  const [sending, setSending] = useState(false);
  if (!user || user.emailVerified || hidden) return null;

  const resend = async () => {
    setSending(true);
    try {
      const { data } = await api.post("/api/user/resend-verification");
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center justify-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
      <span>Please verify your email address.</span>
      <button onClick={resend} disabled={sending} className="font-semibold underline disabled:opacity-50">
        {sending ? "Sending..." : "Send link"}
      </button>
      <button onClick={() => setHidden(true)} aria-label="Hide this message">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export default VerifyEmailBanner;
