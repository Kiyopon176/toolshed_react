import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDashboard } from '../hooks/useDashboard';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { StatCard, BarList, ProgressBar } from '../components/ui/Stats';
import { PageLoader, ErrorState, EmptyState } from '../components/ui/Feedback';
import { StatusBadge } from '../components/projects/ProjectCard';
import { PERIODS } from '../services/statsService';
import { categoryOf } from '../services/models';
import { PHASE_LABELS } from '../utils/rentalLogic';
import { formatMoney } from '../utils/format';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const period = PERIODS.some((p) => p.value === searchParams.get('period')) ? searchParams.get('period') : 'all';
  const { stats, loading, error, reload, catalog } = useDashboard(period);

  const catLabel = (key) => {
    const c = categoryOf(key);
    return `${c.icon} ${c.label}`;
  };

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Hi {user.displayName}, here is how your projects are going.</p>
        </div>
        <div className="segmented" role="group" aria-label="Time period">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              className={`segmented__btn${period === p.value ? ' is-active' : ''}`}
              aria-pressed={period === p.value}
              onClick={() => setSearchParams(p.value === 'all' ? {} : { period: p.value }, { replace: true })}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {loading && !stats && <PageLoader label="Crunching your numbers…" />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {stats && (
        <>
          <div className="stat-grid">
            <StatCard label="Total spent" value={formatMoney(stats.totalSpent)} hint={`${stats.rentalsCount} rentals`} icon="💸" />
            <StatCard label="Average per rental" value={formatMoney(stats.avgPerRental)} hint={`${stats.totalDays} rental days`} icon="📊" />
            <StatCard label="Saved with discounts" value={formatMoney(stats.savedByDiscounts)} hint="Long-rental discounts" icon="🏷️" tone="success" />
            <StatCard
              label="Tools out now"
              value={stats.openNow}
              hint={stats.overdue ? `${stats.overdue} overdue!` : 'None overdue'}
              icon="🧰"
              tone={stats.overdue ? 'danger' : stats.openNow ? 'accent' : 'default'}
            />
            <StatCard label="Active projects" value={stats.activeProjects} hint={`${stats.projectsBudget.length} total`} icon="🗂️" />
            <StatCard label="Budget used" value={`${stats.budgetUsedPct}%`} hint="Across all projects" icon="🎯" tone={stats.budgetUsedPct > 90 ? 'danger' : 'default'} />
          </div>

          {stats.rentalsCount === 0 && stats.projectsBudget.length === 0 && (
            <EmptyState
              icon="🚀"
              title="Nothing here yet"
              action={
                <Link to="/projects?new=1" className="btn btn--primary">
                  Create a project
                </Link>
              }
            >
              Create a project, then rent a tool for it — your statistics will appear here.
            </EmptyState>
          )}

          <div className="dash-grid">
            <section className="card dash-panel">
              <h2 className="h4">Spending by tool category</h2>
              <p className="muted small">Click a category to find more tools like these.</p>
              <BarList
                items={stats.spendingByCategory}
                labelOf={catLabel}
                format={formatMoney}
                onSelect={(key) => navigate(`/tools?category=${key}`)}
                emptyText="No rentals in this period."
              />
            </section>

            <section className="card dash-panel">
              <h2 className="h4">Rentals by status</h2>
              <p className="muted small">Click a status to see those rentals.</p>
              <BarList
                items={stats.rentalsByPhase}
                labelOf={(k) => PHASE_LABELS[k]}
                onSelect={(key) => navigate(`/profile?tab=rentals&phase=${key}`)}
                emptyText="No rentals in this period."
              />
            </section>

            <section className="card dash-panel">
              <h2 className="h4">Project budgets</h2>
              {stats.projectsBudget.length === 0 ? (
                <p className="muted">No projects yet.</p>
              ) : (
                <ul className="budget-list">
                  {stats.projectsBudget.map((p) => (
                    <li key={p.id}>
                      <Link to={`/projects/${p.id}`} className="budget-list__row">
                        <span className="budget-list__title">
                          {p.title} <StatusBadge status={p.status} />
                        </span>
                        <span className="muted small">
                          {formatMoney(p.spent)} / {formatMoney(p.budget)}
                        </span>
                      </Link>
                      <ProgressBar value={p.spent} max={p.budget} label={`${p.title} budget`} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card dash-panel">
              <h2 className="h4">Tools available by district</h2>
              <p className="muted small">Whole catalog · click to browse a district.</p>
              {catalog.loading && !catalog.data && <p className="muted">Loading…</p>}
              {catalog.error && <ErrorState error={catalog.error} onRetry={catalog.reload} />}
              {catalog.data && (
                <BarList
                  items={catalog.data.byDistrict.map((d) => ({ key: d.key, value: d.count }))}
                  labelOf={(k) => `📍 ${k}`}
                  onSelect={(key) => navigate(`/tools?district=${key}`)}
                />
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
