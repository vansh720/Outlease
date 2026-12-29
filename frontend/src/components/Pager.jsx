const Pager = ({ page, pages, onChange }) => {
  if (!pages || pages < 2) return null;
  const button =
    "px-4 py-2 rounded-lg border border-gray-300 font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50";
  return (
    <nav className="flex items-center justify-center gap-4 mt-10 text-sm text-gray-600" aria-label="Pages">
      <button className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button className={button} disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
};

export default Pager;
