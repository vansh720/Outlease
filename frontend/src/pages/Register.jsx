import { useCallback, useState } from "react";
import { toast } from "react-hot-toast";
import AuthModal from "../components/AuthModal";
import Field from "../components/Field";
import SubmitButton from "../components/SubmitButton";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";

const Register = () => {
  const { setShowLogin, setShowRegister, login } = useAppContext();
  const [busy, setBusy] = useState(false);
  const close = useCallback(() => setShowRegister(false), [setShowRegister]);

  const handleRegister = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const { data } = await api.post("/api/user/register", form);
      login(data.token);
      toast.success("Account created. Check your email to verify it");
      close();
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  return (
    <AuthModal title="Create Account" subtitle="Start renting items easily" onClose={close}>
      <form onSubmit={handleRegister} className="space-y-4">
        <Field label="Full Name" name="name" autoComplete="name" maxLength={80} placeholder="Enter your name" autoFocus />
        <Field label="Email" type="email" name="email" autoComplete="email" placeholder="Enter your email" />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          placeholder="At least 8 characters"
        />
        <SubmitButton busy={busy}>Create Account</SubmitButton>
      </form>
      <p className="text-center text-xs text-gray-600 mt-5">
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => {
            close();
            setShowLogin(true);
          }}
          className="text-[#009688] font-semibold hover:underline"
        >
          Login
        </button>
      </p>
    </AuthModal>
  );
};

export default Register;
