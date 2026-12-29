import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import AvatarUpload from "../components/AvatarUpload";
import { useAppContext } from "../context/useAppContext";

const Profile = () => {
  const { user, isOwner } = useAppContext();
  const links = [
    ["/my-bookings", "My bookings"],
    ["/wishlist", "Wishlist"],
    ["/messages", "Messages"],
    [isOwner ? "/owner" : "/owner/add-items", isOwner ? "Owner dashboard" : "List an item"],
    ["/forgot-password", "Change password"],
  ];
  return (
    <div className="min-h-[70vh] bg-canvas px-4 py-10 sm:py-14">
      <div className="card mx-auto max-w-xl overflow-hidden">
        <div className="flex items-center gap-5 p-6 sm:p-8">
          <AvatarUpload className="h-20 w-20 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl">{user.name}</h1>
            <p className="truncate text-muted">{user.email}</p>
            <p className={`mt-1 text-sm font-medium ${user.emailVerified ? "text-brand-600" : "text-amber-700"}`}>
              {user.emailVerified ? "Email verified" : "Email not verified"}
            </p>
          </div>
        </div>
        <ul className="divide-y divide-line border-t border-line">
          {links.map(([to, label]) => (
            <li key={to}>
              <Link
                to={to}
                className="flex min-h-[56px] items-center justify-between px-6 font-medium transition-colors hover:bg-canvas sm:px-8"
              >
                {label} <ChevronRight className="h-4 w-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Profile;
