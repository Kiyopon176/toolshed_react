import { Link, useRouteError } from 'react-router-dom';

/**
 * Router-level error boundary. The most common cause in a PWA is a lazy chunk
 * that cannot be downloaded (offline right after a new deployment).
 */
export function RouteError() {
  const error = useRouteError();
  const offline = !navigator.onLine;
  const chunkError = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(error?.message || '');

  return (
    <div className="container narrow">
      <div className="state state--error" role="alert">
        <div className="state__icon" aria-hidden="true">
          {offline ? '📡' : '🧯'}
        </div>
        <h1 className="h2">{offline || chunkError ? 'This page is not available offline' : 'Unexpected error'}</h1>
        <p>
          {offline || chunkError
            ? 'Connect to the internet and reload — the page will be cached for next time.'
            : error?.statusText || error?.message || 'Something went wrong.'}
        </p>
        <div className="state__actions">
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <Link to="/" className="btn btn--ghost" reloadDocument>
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
