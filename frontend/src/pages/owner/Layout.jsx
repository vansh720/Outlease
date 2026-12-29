import { useState } from "react";
import toast from "react-hot-toast";
import { Outlet } from "react-router-dom";
import Notice from "../../components/Notice";
import NavbarOwner from "../../components/owner/NavbarOwner";
import Sidebar from "../../components/owner/Sidebar";
import { useAppContext } from "../../context/useAppContext";
import api from "../../services/api";

// RequireLogin has already made sure that there is a user
const Layout = () => {
  const { isOwner, fetchUser } = useAppContext();
  const [busy, setBusy] = useState(false);

  const becomeOwner = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await api.post("/api/owner/change-role");
      await fetchUser();
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col">
      <NavbarOwner />
      {isOwner ? (
        <div className="flex">
          <Sidebar />
          <div className="flex-1 min-w-0">
            <Outlet />
          </div>
        </div>
      ) : (
        <Notice
          title="Start earning from your items"
          text="Switch on listing for your account. It is free, and you can still rent from others."
          action={busy ? "Please wait..." : "Become an owner"}
          onAction={becomeOwner}
        />
      )}
    </div>
  );
};

export default Layout;
