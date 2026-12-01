import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import { PHASE_LABELS, canCancel, canReturn } from '../../utils/rentalLogic';
import { formatMoney } from '../../utils/format';
import { formatDate } from '../../utils/dates';
import { categoryOf } from '../../services/models';
import { dataErrorMessage } from '../../services/firestoreHelpers';

export function PhaseBadge({ phase }) {
  return <span className={`badge badge--phase-${phase}`}>{PHASE_LABELS[phase]}</span>;
}

/** List of rentals with Return / Cancel actions. Business rules come from the useRentals hook. */
export function RentalList({ rentals, busyId, onReturn, onCancel, showProject = true }) {
  const { notify } = useToast();
  const [confirm, setConfirm] = useState(null); // { type, rental }

  const run = async () => {
    const { type, rental } = confirm;
    try {
      if (type === 'return') {
        const updated = await onReturn(rental);
        notify(
          updated.lateFee
            ? `Returned with a late fee of ${formatMoney(updated.lateFee)} added to the project.`
            : `“${rental.toolName}” returned — thanks for bringing it back on time!`,
          updated.lateFee ? 'info' : 'success',
        );
      } else {
        await onCancel(rental);
        notify(`Booking cancelled. ${formatMoney(rental.total)} returned to the project budget.`, 'success');
      }
    } catch (e) {
      notify(dataErrorMessage(e), 'error');
    } finally {
      setConfirm(null);
    }
  };

  return (
    <>
      <ul className="rental-list">
        {rentals.map((r) => (
          <li key={r.id} className={`rental rental--${r.phase}`}>
            <span className="rental__icon" aria-hidden="true">
              {categoryOf(r.toolCategory).icon}
            </span>
            <div className="rental__main">
              <Link to={`/tools/${r.toolId}`} className="rental__title">
                {r.toolName}
              </Link>
              <p className="muted small">
                {formatDate(r.startDate)} – {formatDate(r.endDate)} · {r.days} day{r.days > 1 ? 's' : ''} · from {r.ownerName} ({r.district})
                {showProject && (
                  <>
                    {' '}
                    · for <Link to={`/projects/${r.projectId}`}>{r.projectTitle}</Link>
                  </>
                )}
              </p>
              {r.phase === 'overdue' && <p className="small text-danger">Overdue! Late fee so far: {formatMoney(r.pendingLateFee)}</p>}
              {r.lateFee > 0 && <p className="small text-danger">Late fee charged: {formatMoney(r.lateFee)}</p>}
            </div>
            <div className="rental__side">
              <PhaseBadge phase={r.phase} />
              <strong className={r.status === 'cancelled' ? 'strike' : ''}>{formatMoney(r.total + (r.lateFee || 0))}</strong>
              <div className="rental__actions">
                {canReturn(r) && (
                  <button type="button" className="btn btn--secondary btn--sm" disabled={busyId === r.id} onClick={() => setConfirm({ type: 'return', rental: r })}>
                    Return
                  </button>
                )}
                {canCancel(r) && (
                  <button type="button" className="btn btn--ghost btn--sm btn--danger-text" disabled={busyId === r.id} onClick={() => setConfirm({ type: 'cancel', rental: r })}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'return' ? 'Return tool?' : 'Cancel booking?'}
        message={
          confirm?.type === 'return'
            ? confirm.rental.pendingLateFee
              ? `This rental is overdue. A late fee of ${formatMoney(confirm.rental.pendingLateFee)} will be added to “${confirm.rental.projectTitle}”.`
              : `Mark “${confirm?.rental.toolName}” as returned to ${confirm?.rental.ownerName}?`
            : `The booking will be removed and ${formatMoney(confirm?.rental.total || 0)} returned to the project budget.`
        }
        confirmText={confirm?.type === 'return' ? 'Return tool' : 'Cancel booking'}
        danger={confirm?.type === 'cancel'}
        busy={Boolean(busyId)}
        onConfirm={run}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
