// A centred message for empty, error and "not found" states
const Notice = ({ title, text, action, onAction }) => (
  <div className="text-center py-20 px-4 w-full">
    <p className="text-lg font-semibold text-gray-800">{title}</p>
    {text && <p className="text-gray-500 mt-2">{text}</p>}
    {action && (
      <button
        onClick={onAction}
        className="mt-6 bg-teal-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-teal-700 transition"
      >
        {action}
      </button>
    )}
  </div>
);

export default Notice;
