import { useI18n } from '../../i18n/I18nContext';

export function StatCard({ label, value, hint, tone = 'default', icon }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {icon && (
          <span className="stat-card__icon" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <strong className="stat-card__value">{value}</strong>
      {hint && <span className="stat-card__hint">{hint}</span>}
    </div>
  );
}

/**
 * Horizontal bar breakdown. Each row is a button when `onSelect` is given,
 * so the dashboard can navigate to the matching records.
 */
export function BarList({ items, format = (v) => v, onSelect, labelOf = (k) => k, emptyText }) {
  const { t } = useI18n();
  if (!items.length) return <p className="muted">{emptyText || t('dashboard.noData')}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="bar-list">
      {items.map((item) => {
        const content = (
          <>
            <span className="bar-list__label">{labelOf(item.key)}</span>
            <span className="bar-list__track" aria-hidden="true">
              <span className="bar-list__fill" style={{ width: `${(item.value / max) * 100}%` }} />
            </span>
            <span className="bar-list__value">{format(item.value)}</span>
          </>
        );
        return (
          <li key={item.key}>
            {onSelect ? (
              <button type="button" className="bar-list__row is-clickable" onClick={() => onSelect(item.key)}>
                {content}
              </button>
            ) : (
              <div className="bar-list__row">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ProgressBar({ value, max, label }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const tone = pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : 'ok';
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span className={`progress__fill progress__fill--${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
