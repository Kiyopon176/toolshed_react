import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { NetworkStatus, NetworkDot } from './NetworkStatus';
import { PwaPrompt } from './PwaPrompt';
import { PageLoader } from '../ui/Feedback';

/** Shared layout for every page: header, offline indicator, lazy page outlet, footer. */
export function AppLayout() {
  const { pathname } = useLocation();
  // Braces matter: in modern browsers scrollTo() returns a Promise, which must not become the effect cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <NetworkStatus />
      <main id="main" className="main">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="footer">
        <div className="container footer__inner">
          <span>© 2026 ToolShed · Borrow, don&apos;t buy.</span>
          <nav aria-label="Footer" className="footer__links">
            <Link to="/about">About</Link>
            <Link to="/tools">Tools</Link>
            <Link to="/offline">Offline mode</Link>
            <NetworkDot />
          </nav>
        </div>
      </footer>
      <PwaPrompt />
    </div>
  );
}
