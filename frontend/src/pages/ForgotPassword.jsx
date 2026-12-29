import { useState } from "react";
import toast from "react-hot-toast";
import AccountCard from "../components/AccountCard";
import Field from "../components/Field";
import SubmitButton from "../components/SubmitButton";
import api from "../services/api";

const ForgotPassword = () => {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const { data } = await api.post("/api/user/forgot-password", form);
      setMessage(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (message) return <AccountCard title="Check your email" text={message} />;
  return (
    <AccountCard title="Forgot password" text="We will email you a link to choose a new one.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" type="email" name="email" autoComplete="email" placeholder="Enter your email" />
        <SubmitButton busy={busy}>Send reset link</SubmitButton>
      </form>
    </AccountCard>
  );
};

export default ForgotPassword;
