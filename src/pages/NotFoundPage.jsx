import { Link, useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/I18nContext';

export default function NotFoundPage({ title, message }) {
  const { t } = useI18n();
  useDocumentTitle(t('titles.notFound'));
  const { pathname } = useLocation();
  return (
    <div className="container narrow">
      <div className="not-found">
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1 className="h2">{title || t('notFound.title')}</h1>
        <p className="muted">{message || t('notFound.text', { path: pathname })}</p>
        <div className="state__actions">
          <Link to="/" className="btn btn--primary">
            {t('common.goHome')}
          </Link>
          <Link to="/tools" className="btn btn--ghost">
            {t('common.browseTools')}
          </Link>
        </div>
      </div>
    </div>
  );
}
