import { Link } from "react-router-dom";
import { assets } from "../../assets/assets";

const NavbarOwner = () => (
  <header className="sticky top-0 z-[1500] border-b border-line bg-white">
    <div className="flex h-[72px] items-center justify-between gap-4 px-4 lg:px-7">
      <Link to="/" className="flex items-center gap-2">
        <img src={assets.Logo} alt="" className="h-11 w-11 object-contain" />
        <span className="text-xl font-semibold tracking-tight text-brand-700">Outlease</span>
      </Link>
      <Link to="/" className="btn btn-secondary btn-sm">
        Back to renting
      </Link>
    </div>
  </header>
);

export default NavbarOwner;
