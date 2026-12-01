import { useCallback } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTool, useToolBookings } from '../hooks/useTools';
import { useProjects } from '../hooks/useProjects';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FavoriteButton } from '../components/tools/FavoriteButton';
import { RentPanel } from '../components/tools/RentPanel';
import { PageLoader, ErrorState, CachedBanner } from '../components/ui/Feedback';
import NotFoundPage from './NotFoundPage';
import { categoryOf, labelOf, CONDITIONS, POWER_SOURCES, PRICE_TIERS } from '../services/models';
import { formatMoney } from '../utils/format';
import { formatDate, formatTimestamp } from '../utils/dates';

function AuthedRentPanel({ tool, bookings, onRented }) {
  const { projects, loading, error, reload } = useProjects();
  if (loading && !projects.length) return <div className="rent-panel card"><PageLoader label="Loading your projects…" /></div>;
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
  const { isAuthenticated } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: tool, loading, error, reload } = useTool(toolId);
  const bookings = useToolBookings(toolId);
  useDocumentTitle(tool?.name || 'Tool');

  const { reload: reloadBookings } = bookings;
  const onRented = useCallback(
    (rental) => {
      notify(`Booked “${rental.toolName}” for ${formatMoney(rental.total)}.`);
      reloadBookings();
    },
    [notify, reloadBookings],
  );

  if (loading && !tool) return <PageLoader label="Loading tool…" />;
  if (error?.name === 'NotFoundError') {
    return <NotFoundPage title="Tool not found" message="This tool does not exist or was removed by its owner." />;
  }
  if (error) {
    return (
      <div className="container">
        <ErrorState error={error} onRetry={reload} title="Could not load this tool" />
      </div>
    );
  }
  if (!tool) return null;

  const category = categoryOf(tool.category);
  const upcoming = bookings.data?.items || [];

  const details = [
    ['Brand / model', `${tool.brand} · ${tool.model}`],
    ['Category', `${category.icon} ${category.label}`],
    ['Condition', labelOf(CONDITIONS, tool.condition)],
    ['Power source', labelOf(POWER_SOURCES, tool.powerSource)],
    ['Price tier', labelOf(PRICE_TIERS, tool.priceTier)],
    ['Deposit', formatMoney(tool.deposit)],
    ['Minimum rental', `${tool.minRentalDays} day${tool.minRentalDays > 1 ? 's' : ''}`],
    ['Weight', `${tool.weightKg} kg`],
    ['Pick-up district', tool.district],
    ['Delivery', tool.deliveryAvailable ? 'Available 🚚' : 'Pick-up only'],
    ['Listed by', tool.ownerName],
    ['Listed on', formatTimestamp(tool.createdAt)],
  ];

  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <button type="button" className="link-btn" onClick={() => (location.key !== 'default' ? navigate(-1) : navigate('/tools'))}>
          ← Back
        </button>
        <span aria-hidden="true">/</span>
        <Link to="/tools">Tools</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/tools?category=${tool.category}`}>{category.label}</Link>
      </nav>

      <CachedBanner show={tool.fromCache} />

      <div className="details">
        <div className="details__main">
          <div className="details__media card">
            <img src={tool.image} alt={`${category.label} illustration`} width="640" height="400" />
          </div>

          <header className="details__head">
            <div>
              <h1 className="details__title">{tool.name}</h1>
              <p className="muted">
                <span className="rating">★ {tool.rating.toFixed(1)}</span> · {tool.reviewsCount} reviews · 📍 {tool.district}
              </p>
            </div>
            <FavoriteButton tool={tool} withLabel />
          </header>

          <p className="details__price">
            {formatMoney(tool.pricePerDay)}
            <small> / day</small>
          </p>
          <p>{tool.description}</p>

          <h2 className="h4">What&apos;s included</h2>
          <ul className="feature-chips">
            {tool.features.map((f) => (
              <li key={f} className="chip">
                {f}
              </li>
            ))}
          </ul>

          <h2 className="h4">Details</h2>
          <dl className="spec-table">
            {details.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="h4">Availability</h2>
          {bookings.loading && !bookings.data ? (
            <p className="muted">Checking the calendar…</p>
          ) : upcoming.length ? (
            <ul className="booking-list">
              {upcoming.map((b) => (
                <li key={`${b.startDate}-${b.endDate}`}>
                  🔒 Booked {formatDate(b.startDate)} – {formatDate(b.endDate)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">✅ No upcoming bookings — free on any date.</p>
          )}
        </div>

        <aside className="details__aside">
          {isAuthenticated ? (
            <AuthedRentPanel tool={tool} bookings={upcoming} onRented={onRented} />
          ) : (
            <div className="rent-panel card">
              <h2 className="h3">Want to rent it?</h2>
              <p className="muted">Log in to book this tool for one of your projects. Saving it works without an account.</p>
              <Link to="/login" state={{ from: location.pathname }} className="btn btn--primary btn--block">
                Log in to rent
              </Link>
              <Link to="/signup" state={{ from: location.pathname }} className="btn btn--ghost btn--block">
                Create account
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
