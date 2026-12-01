import { useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useI18n } from '../../i18n/I18nContext';

/** Offline/online indicator: persistent bar while offline, short confirmation after reconnecting. */
export function NetworkStatus() {
  const online = useOnlineStatus();
  const { t } = useI18n();
  const [showBack, setShowBack] = useState(false);
  const wasOffline = useRef(!online);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setShowBack(false);
      return undefined;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      setShowBack(true);
      const t = setTimeout(() => setShowBack(false), 3000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [online]);

  if (online && !showBack) return null;
  return (
    <div className={`net-status ${online ? 'net-status--online' : 'net-status--offline'}`} role="status" aria-live="polite">
      {online ? t('net.backOnline') : t('net.offline')}
    </div>
  );
}

/** Small dot shown in the footer, always visible. */
export function NetworkDot() {
  const online = useOnlineStatus();
  const { t } = useI18n();
  return (
    <span className="net-dot">
      <span className={`net-dot__dot ${online ? 'is-online' : 'is-offline'}`} aria-hidden="true" />
      {online ? t('footer.online') : t('footer.offlineStatus')}
    </span>
  );
}
