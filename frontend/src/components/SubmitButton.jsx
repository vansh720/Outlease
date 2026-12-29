const SubmitButton = ({ busy, children }) => (
  <button
    type="submit"
    disabled={busy}
    className="w-full bg-[#009688] hover:bg-[#00796b] text-white text-sm font-semibold py-2.5 rounded-md transition disabled:opacity-60"
  >
    {busy ? "Please wait..." : children}
  </button>
);

export default SubmitButton;
