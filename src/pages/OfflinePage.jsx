import { Link } from 'react-router-dom';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/** Dedicated offline page: explains what is available without a connection. */
export default function OfflinePage() {
  useDocumentTitle('Offline');
  const online = useOnlineStatus();
  return (
    <div className="container narrow">
      <div className="offline-page card">
        <div className="offline-page__icon" aria-hidden="true">
          {online ? '✅' : '📴'}
        </div>
        <h1 className="h2">{online ? 'You are online' : 'You are offline'}</h1>
        <p className="lead">
          {online
            ? 'Everything works. When the connection drops, ToolShed keeps working with what it has already saved.'
            : 'No connection right now. ToolShed keeps working with what it has already saved.'}
        </p>
        <div className="offline-grid">
          <div>
            <h2 className="h4">✅ Available offline</h2>
            <ul>
              <li>The app itself: all pages and navigation</li>
              <li>Tool lists and tool pages you already opened</li>
              <li>Your projects, rentals and saved tools (last synced copy)</li>
              <li>Tool images you have seen before</li>
            </ul>
          </div>
          <div>
            <h2 className="h4">⏸ Needs a connection</h2>
            <ul>
              <li>New searches and filters</li>
              <li>Booking, returning or cancelling rentals</li>
              <li>Creating or editing projects</li>
              <li>Logging in and signing up</li>
            </ul>
          </div>
        </div>
        <div className="state__actions">
          <Link to="/tools" className="btn btn--primary">
            Open saved tools list
          </Link>
          <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
            Try to reconnect
          </button>
        </div>
      </div>
    </div>
  );
}
