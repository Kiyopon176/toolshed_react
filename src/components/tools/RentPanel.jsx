import { Link } from 'react-router-dom';
import { useRentTool } from '../../hooks/useRentTool';
import { FormField } from '../ui/FormField';
import { Alert } from '../ui/Feedback';
import { ProgressBar } from '../ui/Stats';
import { formatMoney } from '../../utils/format';
import { formatDate, todayISO } from '../../utils/dates';

/** "Rent for a project" form — the custom business operation UI. */
export function RentPanel({ tool, projects, bookings, onRented }) {
  const rent = useRentTool({ tool, projects, bookings, onRented });
  const { form, setField, quote, errors, project, warnings, budgetError } = rent;
  const openProjects = projects.filter((p) => p.status !== 'completed');

  if (!projects.length) {
    return (
      <div className="rent-panel card">
        <h2 className="h3">Rent this tool</h2>
        <p className="muted">Rentals are attached to a project so you can track the budget. Create your first project to continue.</p>
        <Link to="/projects?new=1" className="btn btn--primary btn--block">
          + Create a project
        </Link>
      </div>
    );
  }

  const remaining = project ? project.budget - (project.spent || 0) : null;

  return (
    <form
      className="rent-panel card"
      onSubmit={(e) => {
        e.preventDefault();
        rent.submit();
      }}
      noValidate
    >
      <h2 className="h3">Rent for a project</h2>

      <FormField
        as="select"
        label="Project"
        value={form.projectId}
        onChange={(e) => setField('projectId', e.target.value)}
        error={errors.projectId}
        required
      >
        <option value="">Choose a project…</option>
        {openProjects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} — {formatMoney(p.budget - (p.spent || 0))} left
          </option>
        ))}
      </FormField>

      {project && (
        <div className="budget-mini">
          <div className="budget-mini__row">
            <span>Budget used</span>
            <span>
              {formatMoney(project.spent || 0)} / {formatMoney(project.budget)}
            </span>
          </div>
          <ProgressBar value={(project.spent || 0) + (quote?.total || 0)} max={project.budget} label="Budget after this rental" />
        </div>
      )}

      <div className="form-row">
        <FormField
          type="date"
          label="From"
          value={form.startDate}
          min={todayISO()}
          onChange={(e) => setField('startDate', e.target.value)}
          error={errors.startDate}
          required
        />
        <FormField
          type="date"
          label="Until"
          value={form.endDate}
          min={form.startDate || todayISO()}
          onChange={(e) => setField('endDate', e.target.value)}
          error={errors.endDate}
          required
        />
      </div>

      {quote && (
        <dl className="quote">
          <div>
            <dt>
              {quote.days} day{quote.days > 1 ? 's' : ''} × {formatMoney(tool.pricePerDay)}
            </dt>
            <dd>{formatMoney(quote.subtotal)}</dd>
          </div>
          {quote.discountPct > 0 && (
            <div className="quote__discount">
              <dt>Long-rental discount −{quote.discountPct}%</dt>
              <dd>−{formatMoney(quote.discount)}</dd>
            </div>
          )}
          <div className="quote__total">
            <dt>Charged to project</dt>
            <dd>{formatMoney(quote.total)}</dd>
          </div>
          <div className="quote__deposit">
            <dt>Refundable deposit (paid to owner)</dt>
            <dd>{formatMoney(quote.deposit)}</dd>
          </div>
        </dl>
      )}

      {budgetError && <Alert type="error">{budgetError}</Alert>}
      {warnings.map((w) => (
        <Alert key={w} type="warning">
          {w}
        </Alert>
      ))}
      {rent.error && <Alert type="error">{rent.error}</Alert>}
      {rent.success && (
        <Alert type="success">
          Booked {formatDate(rent.success.startDate)} – {formatDate(rent.success.endDate)} for “{rent.success.projectTitle}”.{' '}
          <Link to={`/projects/${rent.success.projectId}`}>View project →</Link>
        </Alert>
      )}

      <button type="submit" className="btn btn--primary btn--block" disabled={rent.submitting || (remaining != null && Boolean(budgetError))}>
        {rent.submitting ? 'Booking…' : quote ? `Book for ${formatMoney(quote.total)}` : 'Book'}
      </button>
      <p className="muted small">Free cancellation until the start date. Late returns cost 1.5× the daily price.</p>
    </form>
  );
}
