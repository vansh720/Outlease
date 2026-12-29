import { Heart, Menu, MessageCircle, PlusCircle, Search, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { useAppContext } from "../context/useAppContext";

const SearchBox = ({ onDone }) => {
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get("search").trim();
    navigate(text ? `/all-items?search=${encodeURIComponent(text)}` : "/all-items");
    onDone?.();
  };

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full">
      <input
        type="search"
        name="search"
        aria-label="Search items"
        placeholder="Search for appliances, cameras, tools..."
        className="w-full pl-10 pr-4 py-2.5 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      <button type="submit" aria-label="Search" className="absolute left-3 top-3 text-gray-400">
        <Search className="w-5 h-5" />
      </button>
    </form>
  );
};

const Navbar = () => {
  const { setShowLogin, user, logout, isOwner } = useAppContext();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMenu = () => setIsMobileMenuOpen(false);

  const links = [
    ...(user
      ? [
          ["/my-bookings", "Bookings"],
          ["/messages", "Messages"],
          ["/profile", "Profile"],
        ]
      : []),
    ["/support", "Support"],
  ];
  const linkStyle = ({ isActive }) =>
    `font-medium transition-colors hover:text-teal-600 ${isActive ? "text-teal-600" : "text-gray-600"}`;
  const handleAuth = () => {
    closeMenu();
    if (user) {
      logout();
      navigate("/");
    } else {
      setShowLogin(true);
    }
  };

  return (
    <nav className="sticky top-0 z-[1500] bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img src={assets.Logo} alt="" className="h-12 w-auto object-contain" />
            <span className="font-bold text-xl text-teal-500 font-sans">Outlease</span>
          </Link>

          <div className="hidden lg:flex flex-1 max-w-xl mx-8">
            <SearchBox />
          </div>

          <div className="hidden lg:flex items-center gap-5">
            <Link
              to={isOwner ? "/owner" : "/owner/add-items"}
              className="flex items-center gap-2 bg-teal-50 text-teal-700 px-4 py-2 rounded-full font-semibold hover:bg-teal-100 transition-colors whitespace-nowrap"
            >
              <PlusCircle className="w-5 h-5" />
              {isOwner ? "Dashboard" : "List an Item"}
            </Link>
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} className={linkStyle}>
                {label}
              </NavLink>
            ))}
            {user && (
              <Link to="/wishlist" aria-label="Wishlist" className="text-gray-600 hover:text-red-500">
                <Heart className="w-5 h-5" />
              </Link>
            )}
            <button
              className="text-gray-600 hover:text-teal-600 font-medium transition-colors"
              onClick={handleAuth}
            >
              {user ? "Logout" : "Login"}
            </button>
          </div>

          <div className="lg:hidden flex items-center gap-4 text-gray-600">
            <Link to="/messages" aria-label="Messages">
              <MessageCircle className="w-6 h-6" />
            </Link>
            <Link to="/my-bookings" aria-label="My bookings">
              <ShoppingBag className="w-6 h-6" />
            </Link>
            <button
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-expanded={isMobileMenuOpen}
              aria-label="Menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 px-4 py-4 flex flex-col items-center gap-4 shadow-lg absolute w-full">
          <SearchBox onDone={closeMenu} />
          <Link
            to={isOwner ? "/owner" : "/owner/add-items"}
            onClick={closeMenu}
            className="w-full flex items-center justify-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg font-semibold"
          >
            <PlusCircle className="w-5 h-5" />
            {isOwner ? "Dashboard" : "List an Item"}
          </Link>
          {[...links, ...(user ? [["/wishlist", "Wishlist"]] : [])].map(([to, label]) => (
            <NavLink key={to} to={to} onClick={closeMenu} className={linkStyle}>
              {label}
            </NavLink>
          ))}
          <button className="text-gray-600 font-medium hover:text-teal-600" onClick={handleAuth}>
            {user ? "Logout" : "Login"}
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
