// The frame of the pages people reach from account emails
const AccountCard = ({ title, text, children }) => (
  <div className="flex min-h-[70vh] items-center justify-center bg-canvas px-4 py-12">
    <div className="card w-full max-w-md p-6 shadow-card sm:p-8">
      <h1 className="text-2xl">{title}</h1>
      {text && <p className="mt-2 text-muted">{text}</p>}
      <div className="mt-6">{children}</div>
    </div>
  </div>
);

export default AccountCard;
