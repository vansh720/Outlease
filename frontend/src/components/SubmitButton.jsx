const SubmitButton = ({ busy, children }) => (
  <button type="submit" disabled={busy} className="btn btn-primary w-full">
    {busy ? "Please wait..." : children}
  </button>
);

export default SubmitButton;
