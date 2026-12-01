import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Registers the service worker and tells the user when
 *  - the app is ready to work offline (first install), or
 *  - a new version was deployed (cache invalidation: old precache is replaced on reload).
 */
export function PwaPrompt() {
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
      <span>{needRefresh ? '🔄 A new version of ToolShed is available.' : '✅ ToolShed is ready to work offline.'}</span>
      <div className="pwa-toast__actions">
        {needRefresh && (
          <button type="button" className="btn btn--primary btn--sm" onClick={() => updateServiceWorker(true)}>
            Update
          </button>
        )}
        <button type="button" className="btn btn--ghost btn--sm" onClick={close}>
          Close
        </button>
      </div>
    </div>
  );
}
