import { useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import AccountCard from "../components/AccountCard";
import SubmitButton from "../components/SubmitButton";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";

const VerifyEmail = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, fetchUser } = useAppContext();
  const [busy, setBusy] = useState(false);
  const token = params.get("token");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/api/user/verify-email", { token });
      if (user) await fetchUser();
      toast.success(data.message);
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  if (!token) return <AccountCard title="Link not valid" text="Please open the link from your email again." />;
  // A button, not an automatic request, so mail scanners that open links do not use up the token
  return (
    <AccountCard title="Verify your email" text="Press the button to confirm your email address.">
      <form onSubmit={handleSubmit}>
        <SubmitButton busy={busy}>Verify email</SubmitButton>
      </form>
    </AccountCard>
  );
};

export default VerifyEmail;
