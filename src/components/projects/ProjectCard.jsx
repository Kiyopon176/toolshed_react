import { Link } from 'react-router-dom';
import { ProgressBar } from '../ui/Stats';
import { labelOf, PROJECT_STATUSES, PROJECT_TYPES } from '../../services/models';
import { formatMoney } from '../../utils/format';
import { formatDate } from '../../utils/dates';

export function StatusBadge({ status }) {
  return <span className={`badge badge--status-${status}`}>{labelOf(PROJECT_STATUSES, status)}</span>;
}

export function ProjectCard({ project, onEdit, onDelete }) {
  const spent = project.spent || 0;
  return (
    <article className="card project-card">
      <header className="project-card__header">
        <div>
          <p className="eyebrow">{labelOf(PROJECT_TYPES, project.type)}</p>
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
          <span>Tool budget</span>
          <span>
            {formatMoney(spent)} / {formatMoney(project.budget)}
          </span>
        </div>
        <ProgressBar value={spent} max={project.budget} label={`${project.title} budget used`} />
      </div>
      <footer className="project-card__actions">
        <Link to={`/projects/${project.id}`} className="btn btn--secondary btn--sm">
          Open
        </Link>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(project)}>
          Edit
        </button>
        <button type="button" className="btn btn--ghost btn--sm btn--danger-text" onClick={() => onDelete(project)}>
          Delete
        </button>
      </footer>
    </article>
  );
}
