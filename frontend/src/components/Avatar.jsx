// A photo, or the first letter of the name when there is none. Set the size with className.
const Avatar = ({ user, className = "h-11 w-11" }) => (
  <span
    className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-semibold text-brand-800 ${className}`}
  >
    {user?.image ? (
      <img src={user.image} alt="" className="h-full w-full object-cover" />
    ) : (
      user?.name?.charAt(0).toUpperCase()
    )}
  </span>
);

export default Avatar;
