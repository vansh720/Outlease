import { Heart, Menu, MessageCircle, Plus, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { useAppContext } from "../context/useAppContext";
import Avatar from "./Avatar";
import PlaceButton from "./PlaceButton";

const SearchBox = ({ onDone }) => {
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get("search").trim();
    navigate(text ? `/all-items?search=${encodeURIComponent(text)}` : "/all-items");
    onDone?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="flex h-11 w-full items-center rounded-full border border-line bg-canvas pl-4 pr-1 transition-colors focus-within:border-brand-600 focus-within:bg-white hover:border-ink/30"
    >
      <PlaceButton short className="max-w-[45%] shrink-0 border-r border-line pr-3 text-sm font-medium" />
      <input
        type="search"
        name="search"
        aria-label="Search items"
        placeholder="Search cameras, tools..."
        className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-muted/80 sm:text-sm"
      />
      <button
        type="submit"
        aria-label="Search"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700"
      >
        <Search className="h-4 w-4" />
      </button>
    </form>
  );
};

const menuItemStyle = "flex min-h-[44px] w-full items-center rounded-lg px-3 text-sm font-medium hover:bg-canvas";

const AccountMenu = ({ user, links, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (event.key === "Escape" || (event.type === "pointerdown" && !ref.current?.contains(event.target))) {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label="Account"
        className="block rounded-full"
      >
        <Avatar user={user} className="h-10 w-10 text-sm" />
      </button>
      {open && (
        <div className="card absolute right-0 top-full mt-3 w-60 animate-rise p-2 shadow-pop">
          <p className="truncate border-b border-line px-3 pb-2.5 pt-1.5 text-sm text-muted">{user.name}</p>
          <div className="pt-2">
            {links.map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className={menuItemStyle}>
                {label}
              </Link>
            ))}
            <button type="button" onClick={onLogout} className={menuItemStyle}>
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const iconLinkStyle =
  "flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-canvas";

const Navbar = () => {
  const { setShowLogin, user, logout, isOwner } = useAppContext();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMenu = () => setIsMobileMenuOpen(false);

  const accountLinks = [
    ["/profile", "Profile"],
    ["/my-bookings", "Bookings"],
    ["/messages", "Messages"],
    ["/wishlist", "Wishlist"],
    ["/support", "Support"],
  ];
  const listLink = isOwner ? ["/owner", "Dashboard"] : ["/owner/add-items", "List an Item"];
  const textLinkStyle = ({ isActive }) =>
    `rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-canvas ${isActive ? "text-brand-600" : "text-ink"}`;
  const handleLogout = () => {
    closeMenu();
    logout();
    navigate("/");
  };
  const openLogin = () => {
    closeMenu();
    setShowLogin(true);
  };

  return (
    <nav className="sticky top-0 z-[1500] border-b border-line bg-white">
      <div className="page flex h-[72px] items-center gap-6">
        <Link to="/" className="flex shrink-0 items-center gap-2" onClick={closeMenu}>
          <img src={assets.Logo} alt="" className="h-11 w-11 object-contain" />
          <span className="text-xl font-semibold tracking-tight text-brand-700">Outlease</span>
        </Link>

        <div className="hidden max-w-xl flex-1 lg:block">
          <SearchBox />
        </div>

        <div className="ml-auto hidden items-center gap-1 lg:flex">
          {user ? (
            <>
              <NavLink to="/my-bookings" className={textLinkStyle}>
                Bookings
              </NavLink>
              <Link to="/messages" aria-label="Messages" className={iconLinkStyle}>
                <MessageCircle className="h-5 w-5" />
              </Link>
              <Link to="/wishlist" aria-label="Wishlist" className={iconLinkStyle}>
                <Heart className="h-5 w-5" />
              </Link>
            </>
          ) : (
            <>
              <NavLink to="/support" className={textLinkStyle}>
                Support
              </NavLink>
              <button type="button" onClick={openLogin} className={textLinkStyle({ isActive: false })}>
                Login
              </button>
            </>
          )}
          <Link to={listLink[0]} className="btn btn-secondary mx-2">
            {!isOwner && <Plus className="h-4 w-4" />}
            {listLink[1]}
          </Link>
          {user && <AccountMenu user={user} links={accountLinks} onLogout={handleLogout} />}
        </div>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
          aria-expanded={isMobileMenuOpen}
          aria-label="Menu"
          className={`${iconLinkStyle} -mr-2 ml-auto lg:hidden`}
        >
          {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {isMobileMenuOpen && (
        <div className="absolute max-h-[calc(100dvh-72px)] w-full animate-rise overflow-y-auto border-b border-line bg-white px-4 pb-6 pt-4 shadow-pop lg:hidden">
          <SearchBox onDone={closeMenu} />
          <div className="mt-4 divide-y divide-line">
            {(user ? accountLinks : [["/support", "Support"]]).map(([to, label]) => (
              <Link key={to} to={to} onClick={closeMenu} className="flex min-h-[52px] items-center font-medium">
                {label}
              </Link>
            ))}
            <button
              type="button"
              onClick={user ? handleLogout : openLogin}
              className="flex min-h-[52px] w-full items-center font-medium"
            >
              {user ? "Logout" : "Login"}
            </button>
          </div>
          <Link to={listLink[0]} onClick={closeMenu} className="btn btn-primary mt-4 w-full">
            {listLink[1]}
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
