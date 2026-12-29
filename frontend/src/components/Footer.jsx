import { Link } from "react-router-dom";
import { RADIUS_KM } from "../utils/constants";

const COLUMNS = [
  ["Explore", [["/all-items", "Browse Items"], ["/map", "Explore Map"], ["/support", "Support"]]],
  ["Account", [["/profile", "My Profile"], ["/my-bookings", "My Bookings"], ["/messages", "Messages"]]],
  [
    "Owner",
    [
      ["/owner/add-items", "List an Item"],
      ["/owner/manage-items", "Manage Items"],
      ["/owner/manage-bookings", "Manage Bookings"],
    ],
  ],
];

const Footer = () => (
  <footer className="border-t border-line bg-canvas">
    <div className="page py-14">
      <div className="grid gap-10 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <p className="text-xl font-semibold tracking-tight text-brand-700">Outlease</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            Rent what you need from people within {RADIUS_KM} km, and earn from what you own.
          </p>
        </div>
        {COLUMNS.map(([title, links]) => (
          <div key={title}>
            <h2 className="text-sm">{title}</h2>
            <ul className="mt-3 text-sm text-muted">
              {links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="inline-block py-1.5 transition-colors hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-12 border-t border-line pt-6 text-sm text-muted">
        © {new Date().getFullYear()} Outlease Marketplace. All rights reserved.
      </p>
    </div>
  </footer>
);

export default Footer;
