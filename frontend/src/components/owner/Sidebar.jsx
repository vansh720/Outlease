import { NavLink } from "react-router-dom";
import { ownerMenuLinks } from "../../assets/assets";
import { useAppContext } from "../../context/useAppContext";
import AvatarUpload from "../AvatarUpload";

const Sidebar = () => {
  const { user } = useAppContext();
  return (
    <div className="min-h-screen flex flex-col items-center pt-8 w-14 md:w-60 shrink-0 border-r border-borderColor text-sm">
      <AvatarUpload className="h-9 w-9 md:h-14 md:w-14" />
      <p className="mt-2 text-base max-md:hidden">{user.name}</p>
      <nav className="w-full mt-6">
        {ownerMenuLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end
            title={link.name}
            className={({ isActive }) =>
              `flex items-center gap-2 w-full py-3 pl-4 border-r-4 ${
                isActive ? "bg-teal-50 text-teal-700 border-teal-600 font-medium" : "text-gray-600 border-transparent"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <img src={isActive ? link.coloredIcon : link.icon} alt="" />
                <span className="max-md:hidden">{link.name}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;
