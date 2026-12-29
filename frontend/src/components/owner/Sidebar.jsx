import { CalendarCheck, LayoutDashboard, Package, Plus } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAppContext } from "../../context/useAppContext";
import AvatarUpload from "../AvatarUpload";

const iconStyle = "hidden h-[18px] w-[18px] sm:block";
const LINKS = [
  ["/owner", "Dashboard", <LayoutDashboard key="icon" className={iconStyle} />],
  ["/owner/manage-bookings", "Bookings", <CalendarCheck key="icon" className={iconStyle} />],
  ["/owner/manage-items", "Items", <Package key="icon" className={iconStyle} />],
  ["/owner/add-items", "Add Item", <Plus key="icon" className={iconStyle} />],
];

// A column on large screens, a row that scrolls sideways on small ones
const Sidebar = () => {
  const { user } = useAppContext();
  return (
    <aside className="shrink-0 border-b border-line bg-white lg:sticky lg:top-[72px] lg:h-[calc(100dvh-72px)] lg:w-64 lg:border-b-0 lg:border-r lg:px-4 lg:py-8">
      <div className="mb-6 hidden items-center gap-3 px-3 lg:flex">
        <AvatarUpload className="h-11 w-11 shrink-0" />
        <p className="truncate font-semibold">{user.name}</p>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-4 py-2 lg:flex-col lg:p-0">
        {LINKS.map(([to, label, icon]) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex min-h-[44px] shrink-0 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                isActive ? "bg-brand-50 text-brand-700" : "text-muted hover:bg-canvas hover:text-ink"
              }`
            }
          >
            {icon}
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
