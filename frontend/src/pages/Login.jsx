import { useCallback, useState } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import AuthModal from "../components/AuthModal";
import Field from "../components/Field";
import SubmitButton from "../components/SubmitButton";
import { useAppContext } from "../context/useAppContext";
import api from "../services/api";

const Login = () => {
  const { setShowLogin, setShowRegister, login } = useAppContext();
  const [busy, setBusy] = useState(false);
  const close = useCallback(() => setShowLogin(false), [setShowLogin]);

  const handleLogin = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const { data } = await api.post("/api/user/login", form);
      login(data.token);
      close();
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };

  return (
    <AuthModal title="Welcome Back" subtitle="Login to continue renting items" onClose={close}>
      <form onSubmit={handleLogin} className="space-y-4">
        <Field label="Email" type="email" name="email" autoComplete="email" placeholder="Enter your email" autoFocus />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
        />
        <Link
          to="/forgot-password"
          onClick={close}
          className="block text-right text-xs text-[#009688] font-semibold hover:underline"
        >
          Forgot password?
        </Link>
        <SubmitButton busy={busy}>Login</SubmitButton>
      </form>
      <p className="text-center text-xs text-gray-600 mt-5">
        Don’t have an account?{" "}
        <button
          type="button"
          onClick={() => {
            close();
            setShowRegister(true);
          }}
          className="text-[#009688] font-semibold hover:underline"
        >
          Create one
        </button>
      </p>
    </AuthModal>
  );
};

export default Login;
