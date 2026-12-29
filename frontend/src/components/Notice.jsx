// A centred message for empty, error and "not found" states
const Notice = ({ title, text, action, onAction }) => (
  <div className="mx-auto w-full max-w-md px-4 py-20 text-center">
    <p className="text-xl font-semibold tracking-tight text-balance">{title}</p>
    {text && <p className="mt-2 text-muted text-pretty">{text}</p>}
    {action && (
      <button onClick={onAction} className="btn btn-primary mt-6">
        {action}
      </button>
    )}
  </div>
);

export default Notice;
