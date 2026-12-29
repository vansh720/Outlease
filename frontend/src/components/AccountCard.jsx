// The frame of the pages people reach from account emails
const AccountCard = ({ title, text, children }) => (
  <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4 py-12">
    <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border p-8">
      <h1 className="text-2xl font-bold text-gray-900 text-center">{title}</h1>
      {text && <p className="text-gray-500 text-sm text-center mt-2">{text}</p>}
      <div className="mt-6">{children}</div>
    </div>
  </div>
);

export default AccountCard;
