import { Link } from 'react-router-dom';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { dataErrorMessage } from '../../services/firestoreHelpers';

export function Spinner({ size = 'md', label = 'Loading…' }) {
  return (
    <span className={`spinner spinner--${size}`} role="status" aria-label={label}>
      <span className="visually-hidden">{label}</span>
    </span>
  );
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <Spinner size="lg" label={label} />
      <p>{label}</p>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="tool-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card skeleton-card">
          <div className="skeleton skeleton--image" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--line short" />
        </div>
      ))}
    </div>
  );
}

/** Error block; automatically switches to an offline explanation when the network is down. */
export function ErrorState({ error, title = 'Something went wrong', onRetry }) {
  const online = useOnlineStatus();
  if (error?.name === 'OfflineError' || !online) {
    return <OfflineNotice onRetry={onRetry} />;
  }
  return (
    <div className="state state--error" role="alert">
      <div className="state__icon" aria-hidden="true">⚠️</div>
      <h3>{title}</h3>
      <p>{typeof error === 'string' ? error : dataErrorMessage(error)}</p>
      {onRetry && (
        <button type="button" className="btn btn--secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function OfflineNotice({ onRetry }) {
  return (
    <div className="state state--offline" role="alert">
      <div className="state__icon" aria-hidden="true">📡</div>
      <h3>You are offline</h3>
      <p>This data has not been saved for offline use yet. Pages you opened before are still available.</p>
      <div className="state__actions">
        <Link to="/offline" className="btn btn--ghost">
          What works offline?
        </Link>
        {onRetry && (
          <button type="button" className="btn btn--secondary" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon = '🧰', title, children, action }) {
  return (
    <div className="state state--empty">
      <div className="state__icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function CachedBanner({ show }) {
  if (!show) return null;
  return (
    <p className="cached-banner" role="note">
      📦 Showing saved data — you are offline or the server is unreachable.
    </p>
  );
}

export function Alert({ type = 'info', children }) {
  if (!children) return null;
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
