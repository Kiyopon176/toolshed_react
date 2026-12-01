import { Link } from 'react-router-dom';
import { useRentTool } from '../../hooks/useRentTool';
import { useI18n } from '../../i18n/I18nContext';
import { FormField } from '../ui/FormField';
import { Alert } from '../ui/Feedback';
import { ProgressBar } from '../ui/Stats';
import { formatMoney } from '../../utils/format';
import { formatDate, todayISO } from '../../utils/dates';

/** "Rent for a project" form — the custom business operation UI. */
export function RentPanel({ tool, projects, bookings, onRented }) {
  const { t } = useI18n();
  const rent = useRentTool({ tool, projects, bookings, onRented });
  const { form, setField, quote, errors, project, warnings, budgetError } = rent;
  const openProjects = projects.filter((p) => p.status !== 'completed');

  if (!projects.length) {
    return (
      <div className="rent-panel card">
        <h2 className="h3">{t('rent.titleNoProjects')}</h2>
        <p className="muted">{t('rent.needProject')}</p>
        <Link to="/projects?new=1" className="btn btn--primary btn--block">
          {t('rent.createProject')}
        </Link>
      </div>
    );
  }

  return (
    <form
      className="rent-panel card"
      onSubmit={(e) => {
        e.preventDefault();
        rent.submit();
      }}
      noValidate
    >
      <h2 className="h3">{t('rent.title')}</h2>

      <FormField
        as="select"
        label={t('rent.project')}
        value={form.projectId}
        onChange={(e) => setField('projectId', e.target.value)}
        error={errors.projectId}
        required
      >
        <option value="">{t('rent.chooseProject')}</option>
        {openProjects.map((p) => (
          <option key={p.id} value={p.id}>
            {t('rent.optionLeft', { title: p.title, amount: formatMoney(p.budget - (p.spent || 0)) })}
          </option>
        ))}
      </FormField>

      {project && (
        <div className="budget-mini">
          <div className="budget-mini__row">
            <span>{t('rent.budgetUsed')}</span>
            <span>
              {formatMoney(project.spent || 0)} / {formatMoney(project.budget)}
            </span>
          </div>
          <ProgressBar value={(project.spent || 0) + (quote?.total || 0)} max={project.budget} label={t('rent.budgetAfter')} />
        </div>
      )}

      <div className="form-row">
        <FormField
          type="date"
          label={t('rent.from')}
          value={form.startDate}
          min={todayISO()}
          onChange={(e) => setField('startDate', e.target.value)}
          error={errors.startDate}
          required
        />
        <FormField
          type="date"
          label={t('rent.until')}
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
            <dt>{t('rent.daysTimes', { count: quote.days, price: formatMoney(tool.pricePerDay) })}</dt>
            <dd>{formatMoney(quote.subtotal)}</dd>
          </div>
          {quote.discountPct > 0 && (
            <div className="quote__discount">
              <dt>{t('rent.discount', { pct: quote.discountPct })}</dt>
              <dd>−{formatMoney(quote.discount)}</dd>
            </div>
          )}
          <div className="quote__total">
            <dt>{t('rent.charged')}</dt>
            <dd>{formatMoney(quote.total)}</dd>
          </div>
          <div className="quote__deposit">
            <dt>{t('rent.deposit')}</dt>
            <dd>{formatMoney(quote.deposit)}</dd>
          </div>
        </dl>
      )}

      {budgetError && <Alert type="error">{budgetError}</Alert>}
      {warnings.map((w) => (
        <Alert key={w.key} type="warning">
          {w}
        </Alert>
      ))}
      {rent.error && <Alert type="error">{rent.error}</Alert>}
      {rent.success && (
        <Alert type="success">
          <>
            {t('rent.success', {
              from: formatDate(rent.success.startDate),
              to: formatDate(rent.success.endDate),
              project: rent.success.projectTitle,
            })}{' '}
            <Link to={`/projects/${rent.success.projectId}`}>{t('rent.viewProject')}</Link>
          </>
        </Alert>
      )}

      <button type="submit" className="btn btn--primary btn--block" disabled={rent.submitting || Boolean(project && budgetError)}>
        {rent.submitting ? t('rent.booking') : quote ? t('rent.bookFor', { total: formatMoney(quote.total) }) : t('rent.book')}
      </button>
      <p className="muted small">{t('rent.note')}</p>
    </form>
  );
}
