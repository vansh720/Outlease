// A labelled text input for the account forms
const Field = ({ label, ...input }) => (
  <label className="block text-xs font-medium text-gray-600">
    {label}
    <input
      required
      className="mt-1 w-full px-3 py-2.5 text-sm font-normal text-gray-900 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#009688]"
      {...input}
    />
  </label>
);

export default Field;
