import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import api, { AUTH_EXPIRED } from "../services/api";
import { socket } from "../services/Socket";
import { AppContext } from "./useAppContext";

export const AppProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [userFailed, setUserFailed] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  const login = useCallback((newToken) => {
    localStorage.setItem("token", newToken);
    setUserFailed(false);
    setToken(newToken);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    toast.success("Logged out");
  }, [clearSession]);

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await api.get("/api/user/data");
      setUser(data.user);
    } catch (error) {
      setUserFailed(true);
      // An expired login has its own message below
      if (error.response?.status !== 401) toast.error(error.message);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    const start = async () => {
      await fetchUser();
    };
    start();
    socket.connect();
    return () => socket.disconnect();
  }, [token, fetchUser]);

  useEffect(() => {
    const onExpired = () => {
      clearSession();
      toast.error("Please log in again");
    };
    window.addEventListener(AUTH_EXPIRED, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED, onExpired);
  }, [clearSession]);

  const toggleWishlist = useCallback(
    async (itemId) => {
      if (!user) {
        setShowLogin(true);
        return;
      }
      const saved = user.wishlist.includes(itemId);
      const apply = (add) =>
        setUser(
          (current) =>
            current && {
              ...current,
              wishlist: add
                ? [...new Set([...current.wishlist, itemId])]
                : current.wishlist.filter((id) => id !== itemId),
            },
        );
      apply(!saved);
      try {
        await (saved ? api.delete : api.put)(`/api/user/wishlist/${itemId}`);
      } catch (error) {
        apply(saved);
        toast.error(error.message);
      }
    },
    [user],
  );

  const value = useMemo(
    () => ({
      user,
      isOwner: user?.role === "owner",
      // True until we know who a stored login belongs to, so pages can wait instead of redirecting
      authLoading: Boolean(token) && !user && !userFailed,
      login,
      logout,
      clearSession,
      fetchUser,
      toggleWishlist,
      showLogin,
      setShowLogin,
      showRegister,
      setShowRegister,
    }),
    [user, token, userFailed, login, logout, clearSession, fetchUser, toggleWishlist, showLogin, showRegister],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
