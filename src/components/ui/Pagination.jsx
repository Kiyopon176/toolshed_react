import { PAGE_SIZES } from '../../services/models';

function pageList(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push('…' + p);
    out.push(p);
  });
  return out;
}

export function Pagination({ page, totalPages, pageSize, total, onPageChange, onPageSizeChange, disabled }) {
  const hasPages = totalPages && totalPages > 1;
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = total ? Math.min(total, page * pageSize) : 0;

  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="pagination__info">
        {total != null ? (
          <>
            Showing <strong>{from}–{to}</strong> of <strong>{total}</strong>
          </>
        ) : (
          `Page ${page}`
        )}
      </p>
      {hasPages && (
        <ul className="pagination__pages">
          <li>
            <button type="button" className="page-btn" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
              ‹
            </button>
          </li>
          {pageList(page, totalPages).map((p) =>
            typeof p === 'string' ? (
              <li key={p} className="page-gap" aria-hidden="true">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  className={`page-btn${p === page ? ' is-active' : ''}`}
                  aria-current={p === page ? 'page' : undefined}
                  disabled={disabled}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            ),
          )}
          <li>
            <button type="button" className="page-btn" disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">
              ›
            </button>
          </li>
        </ul>
      )}
      <label className="pagination__size">
        Per page
        <select className="input input--sm" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
          {PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
    </nav>
  );
}
