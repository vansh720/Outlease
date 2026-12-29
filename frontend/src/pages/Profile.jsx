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
    <div className="bg-gray-50 min-h-[70vh] py-10 px-4">
      <div className="max-w-lg mx-auto bg-white rounded-2xl border shadow-sm p-8">
        <div className="flex items-center gap-5">
          <AvatarUpload className="w-20 h-20 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 truncate">{user.name}</h1>
            <p className="text-gray-500 truncate">{user.email}</p>
            <p className={`text-sm font-medium ${user.emailVerified ? "text-green-600" : "text-amber-600"}`}>
              {user.emailVerified ? "Email verified" : "Email not verified"}
            </p>
          </div>
        </div>
        <ul className="mt-8 divide-y border-t">
          {links.map(([to, label]) => (
            <li key={to}>
              <Link to={to} className="flex justify-between py-3.5 text-gray-700 hover:text-teal-600 font-medium">
                {label} <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Profile;
