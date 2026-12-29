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
    <div className="min-h-screen bg-canvas">
      <NavbarOwner />
      {isOwner ? (
        <div className="lg:flex">
          <Sidebar />
          <div className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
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
