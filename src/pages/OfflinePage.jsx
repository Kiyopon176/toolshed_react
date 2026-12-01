import { Link } from 'react-router-dom';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/I18nContext';

/** Dedicated offline page: explains what is available without a connection. */
export default function OfflinePage() {
  const { t } = useI18n();
  useDocumentTitle(t('titles.offline'));
  const online = useOnlineStatus();
  return (
    <div className="container narrow">
      <div className="offline-page card">
        <div className="offline-page__icon" aria-hidden="true">
          {online ? '✅' : '📴'}
        </div>
        <h1 className="h2">{online ? t('offlinePage.online') : t('offlinePage.offline')}</h1>
        <p className="lead">{online ? t('offlinePage.onlineLead') : t('offlinePage.offlineLead')}</p>
        <div className="offline-grid">
          <div>
            <h2 className="h4">{t('offlinePage.available')}</h2>
            <ul>
              {t('offlinePage.availableItems').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="h4">{t('offlinePage.needs')}</h2>
            <ul>
              {t('offlinePage.needsItems').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="state__actions">
          <Link to="/tools" className="btn btn--primary">
            {t('offlinePage.openTools')}
          </Link>
          <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
            {t('offlinePage.reconnect')}
          </button>
        </div>
      </div>
    </div>
  );
}
