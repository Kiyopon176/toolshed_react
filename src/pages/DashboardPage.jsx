import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDashboard } from '../hooks/useDashboard';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { StatCard, BarList, ProgressBar } from '../components/ui/Stats';
import { PageLoader, ErrorState, EmptyState } from '../components/ui/Feedback';
import { StatusBadge } from '../components/projects/ProjectCard';
import { PERIODS } from '../services/statsService';
import { categoryIcon } from '../services/models';
import { formatMoney } from '../utils/format';

export default function DashboardPage() {
  const { t, tEnum } = useI18n();
  useDocumentTitle(t('titles.dashboard'));
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const period = PERIODS.includes(searchParams.get('period')) ? searchParams.get('period') : 'all';
  const { stats, loading, error, reload, catalog } = useDashboard(period);

  const catLabel = (key) => `${categoryIcon(key)} ${tEnum('category', key)}`;

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <h1>{t('dashboard.title')}</h1>
          <p className="muted">{t('dashboard.greeting', { name: user.displayName })}</p>
        </div>
        <div className="segmented" role="group" aria-label={t('dashboard.periodAria')}>
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              className={`segmented__btn${period === p ? ' is-active' : ''}`}
              aria-pressed={period === p}
              onClick={() => setSearchParams(p === 'all' ? {} : { period: p }, { replace: true })}
            >
              {tEnum('period', p)}
            </button>
          ))}
        </div>
      </header>

      {loading && !stats && <PageLoader label={t('dashboard.crunching')} />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {stats && (
        <>
          <div className="stat-grid">
            <StatCard label={t('dashboard.totalSpent')} value={formatMoney(stats.totalSpent)} hint={t('common.rentalsCount', { count: stats.rentalsCount })} icon="💸" />
            <StatCard label={t('dashboard.avgPerRental')} value={formatMoney(stats.avgPerRental)} hint={t('dashboard.rentalDays', { count: stats.totalDays })} icon="📊" />
            <StatCard label={t('dashboard.saved')} value={formatMoney(stats.savedByDiscounts)} hint={t('dashboard.savedHint')} icon="🏷️" tone="success" />
            <StatCard
              label={t('dashboard.toolsOut')}
              value={stats.openNow}
              hint={stats.overdue ? t('dashboard.overdueHint', { count: stats.overdue }) : t('dashboard.noneOverdue')}
              icon="🧰"
              tone={stats.overdue ? 'danger' : stats.openNow ? 'accent' : 'default'}
            />
            <StatCard label={t('dashboard.activeProjects')} value={stats.activeProjects} hint={t('dashboard.totalHint', { count: stats.projectsBudget.length })} icon="🗂️" />
            <StatCard label={t('dashboard.earned')} value={formatMoney(stats.earned)} hint={t('dashboard.earnedHint')} icon="💰" tone="success" />
            <StatCard
              label={t('dashboard.ownerAction')}
              value={stats.ownerNeedsAction}
              hint={t('dashboard.ownerActionHint', { count: stats.ownerRentalsCount })}
              icon="🔔"
              tone={stats.ownerNeedsAction ? 'accent' : 'default'}
            />
            <StatCard label={t('dashboard.budgetUsed')} value={`${stats.budgetUsedPct}%`} hint={t('dashboard.budgetHint')} icon="🎯" tone={stats.budgetUsedPct > 90 ? 'danger' : 'default'} />
          </div>

          {stats.rentalsCount === 0 && stats.projectsBudget.length === 0 && (
            <EmptyState
              icon="🚀"
              title={t('dashboard.emptyTitle')}
              action={
                <Link to="/projects?new=1" className="btn btn--primary">
                  {t('dashboard.createProject')}
                </Link>
              }
            >
              {t('dashboard.emptyText')}
            </EmptyState>
          )}

          <div className="dash-grid">
            <section className="card dash-panel">
              <h2 className="h4">{t('dashboard.byCategory')}</h2>
              <p className="muted small">{t('dashboard.byCategoryHint')}</p>
              <BarList
                items={stats.spendingByCategory}
                labelOf={catLabel}
                format={formatMoney}
                onSelect={(key) => navigate(`/tools?category=${key}`)}
                emptyText={t('dashboard.noRentals')}
              />
            </section>

            <section className="card dash-panel">
              <h2 className="h4">{t('dashboard.byStatus')}</h2>
              <p className="muted small">{t('dashboard.byStatusHint')}</p>
              <BarList
                items={stats.rentalsByPhase}
                labelOf={(k) => tEnum('phase', k)}
                onSelect={(key) => navigate(`/profile?tab=rentals&phase=${key}`)}
                emptyText={t('dashboard.noRentals')}
              />
            </section>

            <section className="card dash-panel">
              <h2 className="h4">{t('dashboard.budgets')}</h2>
              {stats.projectsBudget.length === 0 ? (
                <p className="muted">{t('dashboard.noProjects')}</p>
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
                      <ProgressBar value={p.spent} max={p.budget} label={t('projects.budgetAria', { title: p.title })} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card dash-panel">
              <h2 className="h4">{t('dashboard.byDistrict')}</h2>
              <p className="muted small">{t('dashboard.byDistrictHint')}</p>
              {catalog.loading && !catalog.data && <p className="muted">{t('common.loading')}</p>}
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
