import { useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

/** Offline/online indicator: persistent bar while offline, short confirmation after reconnecting. */
export function NetworkStatus() {
  const online = useOnlineStatus();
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
      {online ? '✅ Back online — data will sync again.' : '📴 You are offline. Showing saved pages and data; changes are disabled.'}
    </div>
  );
}

/** Small dot shown in the footer, always visible. */
export function NetworkDot() {
  const online = useOnlineStatus();
  return (
    <span className="net-dot">
      <span className={`net-dot__dot ${online ? 'is-online' : 'is-offline'}`} aria-hidden="true" />
      {online ? 'Online' : 'Offline'}
    </span>
  );
}
