import { Outlet } from "react-router-dom";
import { useAppContext } from "../context/useAppContext";
import Loading from "./Loading";
import Notice from "./Notice";

// Wraps routes that need a login. After logging in, the user stays on the page they asked for.
const RequireLogin = () => {
  const { user, authLoading, setShowLogin } = useAppContext();
  if (authLoading) return <Loading />;
  if (!user) {
    return (
      <Notice
        title="Please log in to see this page"
        action="Login"
        onAction={() => setShowLogin(true)}
      />
    );
  }
  return <Outlet />;
};

export default RequireLogin;
