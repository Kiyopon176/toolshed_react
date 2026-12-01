import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import { canCancel, canReturn } from '../../utils/rentalLogic';
import { formatMoney } from '../../utils/format';
import { formatDate } from '../../utils/dates';
import { categoryIcon } from '../../services/models';
import { dataErrorMessage } from '../../services/firestoreHelpers';

export function PhaseBadge({ phase }) {
  const { tEnum } = useI18n();
  return <span className={`badge badge--phase-${phase}`}>{tEnum('phase', phase)}</span>;
}

/** List of rentals with Return / Cancel actions. Business rules come from the useRentals hook. */
export function RentalList({ rentals, busyId, onReturn, onCancel, showProject = true }) {
  const { notify } = useToast();
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(null); // { type, rental }

  const run = async () => {
    const { type, rental } = confirm;
    try {
      if (type === 'return') {
        const updated = await onReturn(rental);
        if (updated.lateFee) {
          notify({ key: 'rentals.returnedLateToast', params: { amount: formatMoney(updated.lateFee) } }, 'info');
        } else {
          notify({ key: 'rentals.returnedToast', params: { tool: rental.toolName } });
        }
      } else {
        await onCancel(rental);
        notify({ key: 'rentals.cancelledToast', params: { amount: formatMoney(rental.total) } });
      }
    } catch (e) {
      notify(dataErrorMessage(e), 'error');
    } finally {
      setConfirm(null);
    }
  };

  const confirmMessage = () => {
    if (!confirm) return '';
    const r = confirm.rental;
    if (confirm.type === 'cancel') return t('rentals.cancelMsg', { amount: formatMoney(r.total) });
    return r.pendingLateFee
      ? t('rentals.returnOverdueMsg', { amount: formatMoney(r.pendingLateFee), project: r.projectTitle })
      : t('rentals.returnMsg', { tool: r.toolName, owner: r.ownerName });
  };

  return (
    <>
      <ul className="rental-list">
        {rentals.map((r) => (
          <li key={r.id} className={`rental rental--${r.phase}`}>
            <span className="rental__icon" aria-hidden="true">
              {categoryIcon(r.toolCategory)}
            </span>
            <div className="rental__main">
              <Link to={`/tools/${r.toolId}`} className="rental__title">
                {r.toolName}
              </Link>
              <p className="muted small">
                {formatDate(r.startDate)} – {formatDate(r.endDate)} · {t('common.day', { count: r.days })} ·{' '}
                {t('rentals.from', { owner: r.ownerName, district: r.district })}
                {showProject && (
                  <>
                    {' '}
                    · {t('rentals.forProject')} <Link to={`/projects/${r.projectId}`}>{r.projectTitle}</Link>
                  </>
                )}
              </p>
              {r.phase === 'overdue' && <p className="small text-danger">{t('rentals.overdue', { amount: formatMoney(r.pendingLateFee) })}</p>}
              {r.lateFee > 0 && <p className="small text-danger">{t('rentals.lateFee', { amount: formatMoney(r.lateFee) })}</p>}
            </div>
            <div className="rental__side">
              <PhaseBadge phase={r.phase} />
              <strong className={r.status === 'cancelled' ? 'strike' : ''}>{formatMoney(r.total + (r.lateFee || 0))}</strong>
              <div className="rental__actions">
                {canReturn(r) && (
                  <button type="button" className="btn btn--secondary btn--sm" disabled={busyId === r.id} onClick={() => setConfirm({ type: 'return', rental: r })}>
                    {t('rentals.return')}
                  </button>
                )}
                {canCancel(r) && (
                  <button type="button" className="btn btn--ghost btn--sm btn--danger-text" disabled={busyId === r.id} onClick={() => setConfirm({ type: 'cancel', rental: r })}>
                    {t('rentals.cancel')}
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'return' ? t('rentals.returnTitle') : t('rentals.cancelTitle')}
        message={confirmMessage()}
        confirmText={confirm?.type === 'return' ? t('rentals.returnBtn') : t('rentals.cancelBtn')}
        danger={confirm?.type === 'cancel'}
        busy={Boolean(busyId)}
        onConfirm={run}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
