import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { NetworkStatus, NetworkDot } from './NetworkStatus';
import { PwaPrompt } from './PwaPrompt';
import { PageLoader } from '../ui/Feedback';
import { useI18n } from '../../i18n/I18nContext';

/** Shared layout for every page: header, offline indicator, lazy page outlet, footer. */
export function AppLayout() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  // Braces matter: in modern browsers scrollTo() returns a Promise, which must not become the effect cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <a href="#main" className="skip-link">
        {t('nav.skip')}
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
          <span>{t('footer.tagline')}</span>
          <nav aria-label={t('footer.nav')} className="footer__links">
            <Link to="/about">{t('footer.about')}</Link>
            <Link to="/tools">{t('footer.tools')}</Link>
            <Link to="/offline">{t('footer.offline')}</Link>
            <NetworkDot />
          </nav>
        </div>
      </footer>
      <PwaPrompt />
    </div>
  );
}
