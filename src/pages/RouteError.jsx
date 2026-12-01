import { Link, useRouteError } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';

/**
 * Router-level error boundary. The most common cause in a PWA is a lazy chunk
 * that cannot be downloaded (offline right after a new deployment).
 */
export function RouteError() {
  const { t } = useI18n();
  const error = useRouteError();
  const offline = !navigator.onLine;
  const chunkError = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(error?.message || '');

  return (
    <div className="container narrow">
      <div className="state state--error" role="alert">
        <div className="state__icon" aria-hidden="true">
          {offline ? '📡' : '🧯'}
        </div>
        <h1 className="h2">{offline || chunkError ? t('routeError.offlineTitle') : t('routeError.title')}</h1>
        <p>{offline || chunkError ? t('routeError.offlineText') : error?.statusText || error?.message || t('errors.generic')}</p>
        <div className="state__actions">
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            {t('common.reload')}
          </button>
          <Link to="/" className="btn btn--ghost" reloadDocument>
            {t('common.home')}
          </Link>
        </div>
      </div>
    </div>
  );
}
