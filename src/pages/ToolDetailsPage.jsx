import { useCallback } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTool, useToolBookings } from '../hooks/useTools';
import { useProjects } from '../hooks/useProjects';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FavoriteButton } from '../components/tools/FavoriteButton';
import { RentPanel } from '../components/tools/RentPanel';
import { PageLoader, ErrorState, CachedBanner } from '../components/ui/Feedback';
import NotFoundPage from './NotFoundPage';
import { categoryIcon } from '../services/models';
import { formatMoney } from '../utils/format';
import { formatDate, formatTimestamp } from '../utils/dates';

function AuthedRentPanel({ tool, bookings, onRented }) {
  const { t } = useI18n();
  const { projects, loading, error, reload } = useProjects();
  if (loading && !projects.length) {
    return (
      <div className="rent-panel card">
        <PageLoader label={t('details.loadingProjects')} />
      </div>
    );
  }
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <RentPanel
      tool={tool}
      projects={projects}
      bookings={bookings}
      onRented={(rental) => {
        reload(); // refresh project budgets after the operation
        onRented(rental);
      }}
    />
  );
}

export default function ToolDetailsPage() {
  const { toolId } = useParams();
  const { isAuthenticated, user } = useAuth();
  const { notify } = useToast();
  const { t, tEnum } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: tool, loading, error, reload } = useTool(toolId);
  const bookings = useToolBookings(toolId);
  useDocumentTitle(tool?.name || t('titles.tool'));

  const { reload: reloadBookings } = bookings;
  const onRented = useCallback(
    (rental) => {
      notify({ key: 'details.bookedToast', params: { name: rental.toolName, total: formatMoney(rental.total) } });
      reloadBookings();
    },
    [notify, reloadBookings],
  );

  if (loading && !tool) return <PageLoader label={t('details.loading')} />;
  if (error?.name === 'NotFoundError') {
    return <NotFoundPage title={t('details.notFound')} message={t('details.notFoundText')} />;
  }
  if (error) {
    return (
      <div className="container">
        <ErrorState error={error} onRetry={reload} title={t('details.loadError')} />
      </div>
    );
  }
  if (!tool) return null;

  const categoryLabel = tEnum('category', tool.category);
  const upcoming = bookings.data?.items || [];

  const details = [
    ['brandModel', `${tool.brand} · ${tool.model}`],
    ['category', `${categoryIcon(tool.category)} ${categoryLabel}`],
    ['condition', tEnum('condition', tool.condition)],
    ['power', tEnum('power', tool.powerSource)],
    ['tier', tEnum('tier', tool.priceTier)],
    ['deposit', formatMoney(tool.deposit)],
    ['minRental', t('common.day', { count: tool.minRentalDays })],
    ['weight', t('details.kg', { value: tool.weightKg })],
    ['district', tool.district],
    ['delivery', tool.deliveryAvailable ? t('details.deliveryYes') : t('details.pickupOnly')],
    ['owner', tool.ownerName],
    ['listed', formatTimestamp(tool.createdAt)],
  ];

  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label={t('details.breadcrumb')}>
        <button type="button" className="link-btn" onClick={() => (location.key !== 'default' ? navigate(-1) : navigate('/tools'))}>
          {t('details.back')}
        </button>
        <span aria-hidden="true">/</span>
        <Link to="/tools">{t('details.tools')}</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/tools?category=${tool.category}`}>{categoryLabel}</Link>
      </nav>

      <CachedBanner show={tool.fromCache} />

      <div className="details">
        <div className="details__main">
          <div className="details__media card">
            <img src={tool.image} alt={t('details.illustration', { category: categoryLabel })} width="640" height="400" />
          </div>

          <header className="details__head">
            <div>
              <h1 className="details__title">{tool.name}</h1>
              <p className="muted">
                {tool.reviewsCount ? (
                  <>
                    <span className="rating">★ {tool.rating.toFixed(1)}</span> · {t('details.reviews', { count: tool.reviewsCount })}
                  </>
                ) : (
                  <span className="badge badge--accent">{t('tools.newListing')}</span>
                )}{' '}
                · 📍 {tool.district}
              </p>
            </div>
            <FavoriteButton tool={tool} withLabel />
          </header>

          <p className="details__price">
            {formatMoney(tool.pricePerDay)}
            <small>{t('details.perDay')}</small>
          </p>
          <p>{tool.description}</p>

          <h2 className="h4">{t('details.included')}</h2>
          <ul className="feature-chips">
            {tool.features.map((f) => (
              <li key={f} className="chip">
                {f}
              </li>
            ))}
          </ul>

          <h2 className="h4">{t('details.details')}</h2>
          <dl className="spec-table">
            {details.map(([k, v]) => (
              <div key={k}>
                <dt>{t(`details.fields.${k}`)}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="h4">{t('details.availability')}</h2>
          {bookings.loading && !bookings.data ? (
            <p className="muted">{t('details.checking')}</p>
          ) : upcoming.length ? (
            <ul className="booking-list">
              {upcoming.map((b) => (
                <li key={`${b.startDate}-${b.endDate}`}>{t('details.booked', { from: formatDate(b.startDate), to: formatDate(b.endDate) })}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t('details.free')}</p>
          )}
        </div>

        <aside className="details__aside">
          {isAuthenticated && user.uid === tool.ownerId ? (
            <div className="rent-panel card">
              <h2 className="h3">{t('details.ownTitle')}</h2>
              <p className="muted">{t('details.ownText')}</p>
              <Link to="/my-tools" className="btn btn--primary btn--block">
                {t('details.ownRequests')}
              </Link>
              <Link to="/my-tools?tab=listings" className="btn btn--ghost btn--block">
                {t('details.ownEdit')}
              </Link>
            </div>
          ) : isAuthenticated ? (
            <AuthedRentPanel tool={tool} bookings={upcoming} onRented={onRented} />
          ) : (
            <div className="rent-panel card">
              <h2 className="h3">{t('details.guestTitle')}</h2>
              <p className="muted">{t('details.guestText')}</p>
              <Link to="/login" state={{ from: location.pathname }} className="btn btn--primary btn--block">
                {t('details.loginToRent')}
              </Link>
              <Link to="/signup" state={{ from: location.pathname }} className="btn btn--ghost btn--block">
                {t('details.createAccount')}
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
