import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../../i18n/I18nContext';

/**
 * Registers the service worker and tells the user when
 *  - the app is ready to work offline (first install), or
 *  - a new version was deployed (cache invalidation: old precache is replaced on reload).
 */
export function PwaPrompt() {
  const { t } = useI18n();
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      // Check for a new deployment every hour while the app is open.
      if (registration) setInterval(() => registration.update(), 60 * 60 * 1000);
    },
  });

  if (!offlineReady && !needRefresh) return null;
  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div className="pwa-toast" role="alert">
      <span>{needRefresh ? t('pwa.newVersion') : t('pwa.offlineReady')}</span>
      <div className="pwa-toast__actions">
        {needRefresh && (
          <button type="button" className="btn btn--primary btn--sm" onClick={() => updateServiceWorker(true)}>
            {t('pwa.update')}
          </button>
        )}
        <button type="button" className="btn btn--ghost btn--sm" onClick={close}>
          {t('common.close')}
        </button>
      </div>
    </div>
  );
}
