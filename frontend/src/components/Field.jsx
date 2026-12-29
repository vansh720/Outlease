// A labelled text input for the account forms
const Field = ({ label, ...input }) => (
  <label className="label">
    {label}
    <input required className="field mt-1.5 font-normal" {...input} />
  </label>
);

export default Field;
