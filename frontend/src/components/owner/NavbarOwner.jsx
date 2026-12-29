import { Link } from "react-router-dom";
import { assets } from "../../assets/assets";
import { useAppContext } from "../../context/useAppContext";

const NavbarOwner = () => {
  const { user } = useAppContext();
  return (
    <div className="flex items-center justify-between px-6 md:px-10 py-1 border-b">
      <Link to="/">
        <img src={assets.Logo} alt="Outlease home" className="h-16 w-auto" />
      </Link>
      <p>Welcome, {user.name}</p>
    </div>
  );
};

export default NavbarOwner;
