import { Link } from 'react-router-dom';
import { ProgressBar } from '../ui/Stats';
import { useI18n } from '../../i18n/I18nContext';
import { formatMoney } from '../../utils/format';
import { formatDate } from '../../utils/dates';

export function StatusBadge({ status }) {
  const { tEnum } = useI18n();
  return <span className={`badge badge--status-${status}`}>{tEnum('projectStatus', status)}</span>;
}

export function ProjectCard({ project, onEdit, onDelete }) {
  const { t, tEnum } = useI18n();
  const spent = project.spent || 0;
  return (
    <article className="card project-card">
      <header className="project-card__header">
        <div>
          <p className="eyebrow">{tEnum('projectType', project.type)}</p>
          <h3 className="project-card__title">
            <Link to={`/projects/${project.id}`}>{project.title}</Link>
          </h3>
        </div>
        <StatusBadge status={project.status} />
      </header>
      {project.description && <p className="project-card__desc">{project.description}</p>}
      <p className="muted small">
        🗓 {formatDate(project.startDate)} → {formatDate(project.endDate)}
      </p>
      <div className="budget-mini">
        <div className="budget-mini__row">
          <span>{t('projects.toolBudget')}</span>
          <span>
            {formatMoney(spent)} / {formatMoney(project.budget)}
          </span>
        </div>
        <ProgressBar value={spent} max={project.budget} label={t('projects.budgetAria', { title: project.title })} />
      </div>
      <footer className="project-card__actions">
        <Link to={`/projects/${project.id}`} className="btn btn--secondary btn--sm">
          {t('common.open')}
        </Link>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(project)}>
          {t('common.edit')}
        </button>
        <button type="button" className="btn btn--ghost btn--sm btn--danger-text" onClick={() => onDelete(project)}>
          {t('common.delete')}
        </button>
      </footer>
    </article>
  );
}
