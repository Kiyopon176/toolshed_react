import { Link, useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage({ title = 'Page not found', message }) {
  useDocumentTitle('Not found');
  const { pathname } = useLocation();
  return (
    <div className="container narrow">
      <div className="not-found">
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1 className="h2">{title}</h1>
        <p className="muted">{message || <>Nothing lives at <code>{pathname}</code>. Maybe the tool was borrowed and never returned?</>}</p>
        <div className="state__actions">
          <Link to="/" className="btn btn--primary">
            Go home
          </Link>
          <Link to="/tools" className="btn btn--ghost">
            Browse tools
          </Link>
        </div>
      </div>
    </div>
  );
}
