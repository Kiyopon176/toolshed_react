import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useProject } from '../hooks/useProjects';
import { useRentals } from '../hooks/useRentals';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ProjectForm } from '../components/projects/ProjectForm';
import { StatusBadge } from '../components/projects/ProjectCard';
import { RentalList } from '../components/rentals/RentalList';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState } from '../components/ui/Feedback';
import { StatCard, ProgressBar } from '../components/ui/Stats';
import NotFoundPage from './NotFoundPage';
import { formatMoney } from '../utils/format';
import { formatDate } from '../utils/dates';
import { dataErrorMessage } from '../services/firestoreHelpers';

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const { t, tEnum } = useI18n();
  const { project, rentals, save, remove } = useProject(projectId);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(project.data?.title || t('titles.project'));

  // After a return/cancel the project budget changes on the server → refetch it.
  const { reload: reloadProject } = project;
  const onRentalChange = useCallback(() => reloadProject(), [reloadProject]);
  const { rentals: list, busyId, returnRental, cancel } = useRentals({ initial: rentals, onChange: onRentalChange });

  const summary = useMemo(() => {
    const charged = list.filter((r) => r.status !== 'cancelled');
    return {
      tools: new Set(charged.map((r) => r.toolId)).size,
      days: charged.reduce((s, r) => s + r.days, 0),
      open: list.filter((r) => ['active', 'overdue', 'upcoming'].includes(r.phase)).length,
      lateFees: charged.reduce((s, r) => s + (r.lateFee || 0), 0),
    };
  }, [list]);

  if (project.loading && !project.data) return <PageLoader label={t('projectDetails.loading')} />;
  if (project.error?.name === 'NotFoundError') {
    return <NotFoundPage title={t('projectDetails.notFound')} message={t('projectDetails.notFoundText')} />;
  }
  if (project.error) {
    return (
      <div className="container">
        <ErrorState error={project.error} onRetry={project.reload} />
      </div>
    );
  }
  const p = project.data;
  if (!p) return null;
  const spent = p.spent || 0;

  const handleDelete = async () => {
    setBusy(true);
    try {
      await remove();
      notify({ key: 'projects.deletedToast', params: { title: p.title } }, 'info');
      navigate('/projects', { replace: true });
    } catch (e) {
      notify(dataErrorMessage(e), 'error', 6000);
      setDeleting(false);
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label={t('details.breadcrumb')}>
        <Link to="/projects">{t('projects.title')}</Link>
        <span aria-hidden="true">/</span>
        <span>{p.title}</span>
      </nav>

      <header className="page-head">
        <div>
          <p className="eyebrow">{tEnum('projectType', p.type)}</p>
          <h1>
            {p.title} <StatusBadge status={p.status} />
          </h1>
          <p className="muted">
            🗓 {formatDate(p.startDate)} → {formatDate(p.endDate)}
          </p>
          {p.description && <p>{p.description}</p>}
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--secondary" onClick={() => setEditing(true)}>
            {t('common.edit')}
          </button>
          <button type="button" className="btn btn--ghost btn--danger-text" onClick={() => setDeleting(true)}>
            {t('common.delete')}
          </button>
        </div>
      </header>

      <section className="card budget-card">
        <div className="budget-card__row">
          <div>
            <p className="eyebrow">{t('projectDetails.budget')}</p>
            <p className="budget-card__amount">
              {formatMoney(spent)} <small>{t('projectDetails.of', { amount: formatMoney(p.budget) })}</small>
            </p>
          </div>
          <p className={spent > p.budget ? 'text-danger' : 'muted'}>
            {spent > p.budget
              ? t('projectDetails.overBy', { amount: formatMoney(spent - p.budget) })
              : t('projectDetails.left', { amount: formatMoney(p.budget - spent) })}
          </p>
        </div>
        <ProgressBar value={spent} max={p.budget} label={t('projectDetails.budgetUsed')} />
      </section>

      <div className="stat-grid">
        <StatCard label={t('projectDetails.toolsRented')} value={summary.tools} icon="🧰" />
        <StatCard label={t('projectDetails.rentalDays')} value={summary.days} icon="📅" />
        <StatCard label={t('projectDetails.openRentals')} value={summary.open} icon="⏳" tone={summary.open ? 'accent' : 'default'} />
        <StatCard label={t('projectDetails.lateFees')} value={formatMoney(summary.lateFees)} icon="⚠️" tone={summary.lateFees ? 'danger' : 'default'} />
      </div>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">{t('projectDetails.rentedTools')}</h2>
          {p.status !== 'completed' && (
            <Link to="/tools" className="btn btn--primary btn--sm">
              {t('projectDetails.rentTool')}
            </Link>
          )}
        </div>
        {rentals.loading && !rentals.data && <PageLoader label={t('projectDetails.loadingRentals')} />}
        {rentals.error && <ErrorState error={rentals.error} onRetry={rentals.reload} />}
        {rentals.data && list.length === 0 && (
          <EmptyState
            icon="🧰"
            title={t('projectDetails.emptyTitle')}
            action={
              <Link to="/tools" className="btn btn--secondary">
                {t('common.findTool')}
              </Link>
            }
          >
            {t('projectDetails.emptyText', { title: p.title })}
          </EmptyState>
        )}
        {list.length > 0 && <RentalList rentals={list} busyId={busyId} onReturn={returnRental} onCancel={cancel} showProject={false} />}
      </section>

      <Modal open={editing} title={t('projects.editTitle')} onClose={() => setEditing(false)}>
        <ProjectForm
          initial={p}
          onSubmit={async (values) => {
            await save(values);
            notify('projects.updatedToast');
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </Modal>
      <ConfirmDialog
        open={deleting}
        title={t('projects.deleteTitle')}
        message={t('projects.deleteMessage', { title: p.title })}
        confirmText={t('common.delete')}
        danger
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}
