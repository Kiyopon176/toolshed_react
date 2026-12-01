import { isValidElement } from 'react';
import { Link } from 'react-router-dom';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useI18n } from '../../i18n/I18nContext';
import { dataErrorMessage } from '../../services/firestoreHelpers';

export function Spinner({ size = 'md', label }) {
  const { t } = useI18n();
  const text = label || t('common.loading');
  return (
    <span className={`spinner spinner--${size}`} role="status" aria-label={text}>
      <span className="visually-hidden">{text}</span>
    </span>
  );
}

export function PageLoader({ label }) {
  const { t } = useI18n();
  const text = label || t('common.loading');
  return (
    <div className="page-loader">
      <Spinner size="lg" label={text} />
      <p>{text}</p>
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
export function ErrorState({ error, title, onRetry }) {
  const { t } = useI18n();
  const online = useOnlineStatus();
  if (error?.name === 'OfflineError' || !online) {
    return <OfflineNotice onRetry={onRetry} />;
  }
  return (
    <div className="state state--error" role="alert">
      <div className="state__icon" aria-hidden="true">⚠️</div>
      <h3>{title || t('feedback.errorTitle')}</h3>
      <p>{t(dataErrorMessage(error))}</p>
      {onRetry && (
        <button type="button" className="btn btn--secondary" onClick={onRetry}>
          {t('common.tryAgain')}
        </button>
      )}
    </div>
  );
}

export function OfflineNotice({ onRetry }) {
  const { t } = useI18n();
  return (
    <div className="state state--offline" role="alert">
      <div className="state__icon" aria-hidden="true">📡</div>
      <h3>{t('feedback.offlineTitle')}</h3>
      <p>{t('feedback.offlineText')}</p>
      <div className="state__actions">
        <Link to="/offline" className="btn btn--ghost">
          {t('feedback.whatWorksOffline')}
        </Link>
        {onRetry && (
          <button type="button" className="btn btn--secondary" onClick={onRetry}>
            {t('common.retry')}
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
  const { t } = useI18n();
  if (!show) return null;
  return (
    <p className="cached-banner" role="note">
      {t('feedback.cached')}
    </p>
  );
}

/** Alert; string children may be i18n keys or descriptors and are translated. */
export function Alert({ type = 'info', children }) {
  const { t } = useI18n();
  if (!children) return null;
  const isMessage = typeof children === 'string' || (children && !isValidElement(children) && typeof children.key === 'string');
  const content = isMessage ? t(children) : children;
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      {content}
    </div>
  );
}
