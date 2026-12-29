import { Check } from "lucide-react";
import { Link } from "react-router-dom";

const POINTS = [
  "₹50,000 Damage Protection",
  "Choose who you rent to",
  "Flexible pricing (daily/weekly/monthly)",
];

const EarnBanner = () => (
  <section className="page pb-24">
    <div className="grid overflow-hidden rounded-3xl bg-brand-900 text-white lg:grid-cols-2">
      <div className="p-8 sm:p-12 lg:p-16">
        <h2 className="text-3xl sm:text-4xl">Got items gathering dust? <span className="block">Turn them into cash.</span></h2>
        <p className="mt-4 max-w-lg leading-relaxed text-brand-100">
          List your unused appliances, cameras, tools, or furniture. We handle the verification, payments,
          and insurance so you can rent out with peace of mind.
        </p>
        <ul className="mt-8 space-y-3">
          {POINTS.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <Check className="h-4 w-4 shrink-0 text-brand-300" /> {point}
            </li>
          ))}
        </ul>
        <Link to="/owner/add-items" className="btn mt-10 bg-white text-brand-800 hover:bg-brand-50">
          List an Item for Free
        </Link>
      </div>
      <div className="relative min-h-[16rem]">
        <img
          src="https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&q=75&w=1000"
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute bottom-6 left-6 rounded-2xl bg-white px-5 py-4 text-ink shadow-pop">
          <p className="text-sm text-muted">Average earner makes</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">
            ₹8,500<span className="text-base font-normal text-muted">/mo</span>
          </p>
        </div>
      </div>
    </div>
  </section>
);

export default EarnBanner;
