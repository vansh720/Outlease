import { useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import AccountCard from "../components/AccountCard";
import Field from "../components/Field";
import SubmitButton from "../components/SubmitButton";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setShowLogin, clearSession } = useAppContext();
  const [busy, setBusy] = useState(false);
  const token = params.get("token");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { password, repeat } = Object.fromEntries(new FormData(event.currentTarget));
    if (password !== repeat) {
      toast.error("The passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post("/api/user/reset-password", { token, password });
      clearSession(); // the server has signed out every device, including this one
      toast.success(data.message);
      navigate("/", { replace: true });
      setShowLogin(true);
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  if (!token) return <AccountCard title="Link not valid" text="Please open the link from your email again." />;
  return (
    <AccountCard title="Choose a new password">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="New password" type="password" name="password" autoComplete="new-password" minLength={8} />
        <Field label="Repeat password" type="password" name="repeat" autoComplete="new-password" minLength={8} />
        <SubmitButton busy={busy}>Change password</SubmitButton>
      </form>
    </AccountCard>
  );
};

export default ResetPassword;
