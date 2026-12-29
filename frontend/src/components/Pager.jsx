const Pager = ({ page, pages, onChange }) => {
  if (!pages || pages < 2) return null;
  return (
    <nav className="mt-12 flex items-center justify-center gap-4 text-sm text-muted" aria-label="Pages">
      <button className="btn btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="tabular-nums">
        Page {page} of {pages}
      </span>
      <button className="btn btn-secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
};

export default Pager;
