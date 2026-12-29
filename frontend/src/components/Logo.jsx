// Two halves passing one thing around: lent, and returned. public/Outlease.svg is the same mark.
const HALF =
  "M8.02 9.61A21.5 21.5 0 0 1 42.23 35.39Q39.78 28.82 35.16 21.22A11.5 11.5 0 0 0 12.53 24.80Q9.30 16.51 8.02 9.61Z";

const Logo = () => (
  <span className="flex items-center gap-2.5">
    <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0" aria-hidden="true">
      <path d={HALF} fill="#14a294" />
      <path d={HALF} transform="rotate(180 24 24)" className="fill-brand-900" />
    </svg>
    <span className="text-[1.375rem] font-semibold leading-none tracking-tight text-brand-900">Outlease</span>
  </span>
);

export default Logo;
