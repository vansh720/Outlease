import { Link } from "react-router-dom";
import Logo from "../Logo";

const NavbarOwner = () => (
  <header className="sticky top-0 z-[1500] border-b border-line bg-white">
    <div className="flex h-[72px] items-center justify-between gap-4 px-4 lg:px-7">
      <Link to="/">
        <Logo />
      </Link>
      <Link to="/" className="btn btn-secondary btn-sm">
        Back to renting
      </Link>
    </div>
  </header>
);

export default NavbarOwner;
