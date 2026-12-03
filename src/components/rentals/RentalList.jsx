import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../ui/Modal';
import { HandshakeSteps } from './HandshakeSteps';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import { actionsFor } from '../../utils/rentalLogic';
import { formatMoney } from '../../utils/format';
import { formatDate } from '../../utils/dates';
import { categoryIcon } from '../../services/models';
import { dataErrorMessage } from '../../services/firestoreHelpers';

export function PhaseBadge({ phase }) {
  const { tEnum } = useI18n();
  return <span className={`badge badge--phase-${phase}`}>{tEnum('phase', phase)}</span>;
}

const DANGER_ACTIONS = ['cancel', 'reject'];
const PRIMARY_ACTIONS = ['approve', 'handOver', 'confirmReceipt', 'markReturned', 'confirmReturn'];

/**
 * Rentals list for either side of the deal.
 *  role="renter" — my requests/rentals (cancel, confirm receipt, mark returned)
 *  role="owner"  — requests for my tools (approve/reject, handed over, confirm return)
 * Allowed actions come from the state machine in utils/rentalLogic (same rules as firestore.rules).
 */
export function RentalList({ rentals, busyId, onAction, role = 'renter', showProject = true }) {
  const { notify } = useToast();
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(null); // { action, rental }

  const params = (r) => ({
    tool: r.toolName,
    owner: r.ownerName,
    renter: r.renterName,
    amount: formatMoney(r.total),
    fee: formatMoney(r.pendingLateFee),
    from: formatDate(r.startDate),
    to: formatDate(r.endDate),
  });

  const run = async () => {
    const { action, rental } = confirm;
    try {
      const updated = await onAction(action, rental);
      const fee = updated.lateFee ? formatMoney(updated.lateFee) : null;
      notify(
        { key: fee ? 'rentals.toast.confirmReturnLate' : `rentals.toast.${action}`, params: { ...params(rental), fee } },
        DANGER_ACTIONS.includes(action) ? 'info' : 'success',
      );
    } catch (e) {
      notify(dataErrorMessage(e), 'error');
    } finally {
      setConfirm(null);
    }
  };

  const waitingText = (r) => {
    const key = `rentals.waiting.${role}.${r.phase}`;
    const text = t(key, params(r));
    return text === key ? null : text;
  };

  const confirmMessage = () => {
    if (!confirm) return '';
    const { action, rental } = confirm;
    const late = ['markReturned', 'confirmReturn'].includes(action) && rental.pendingLateFee > 0;
    return t(`rentals.confirm.${action}${late ? 'Late' : ''}`, params(rental));
  };

  return (
    <>
      <ul className="rental-list">
        {rentals.map((r) => {
          const actions = actionsFor(role, r);
          const waiting = waitingText(r);
          return (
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
                  {role === 'owner'
                    ? t('rentals.renterIs', { renter: r.renterName })
                    : t('rentals.from', { owner: r.ownerName, district: r.district })}
                  {role === 'renter' && showProject && (
                    <>
                      {' '}
                      · {t('rentals.forProject')} <Link to={`/projects/${r.projectId}`}>{r.projectTitle}</Link>
                    </>
                  )}
                </p>
                {role === 'owner' && r.renterEmail && r.status !== 'rejected' && (
                  <p className="small">
                    ✉️ <a href={`mailto:${r.renterEmail}`}>{r.renterEmail}</a>
                  </p>
                )}
                <HandshakeSteps rental={r} />
                {waiting && <p className="rental__waiting small">⏳ {waiting}</p>}
                {r.phase === 'overdue' && <p className="small text-danger">{t('rentals.overdue', { amount: formatMoney(r.pendingLateFee) })}</p>}
                {r.lateFee > 0 && <p className="small text-danger">{t('rentals.lateFee', { amount: formatMoney(r.lateFee) })}</p>}
              </div>
              <div className="rental__side">
                <PhaseBadge phase={r.phase} />
                <strong className={['cancelled', 'rejected'].includes(r.status) ? 'strike' : ''}>{formatMoney(r.total + (r.lateFee || 0))}</strong>
                {actions.length > 0 && (
                  <div className="rental__actions">
                    {actions.map((action) => (
                      <button
                        key={action}
                        type="button"
                        className={`btn btn--sm ${PRIMARY_ACTIONS.includes(action) ? 'btn--primary' : 'btn--ghost btn--danger-text'}`}
                        disabled={busyId === r.id}
                        onClick={() => setConfirm({ action, rental: r })}
                      >
                        {t(`rentals.actions.${action}`)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm ? t(`rentals.actions.${confirm.action}`) : ''}
        message={confirmMessage()}
        confirmText={confirm ? t(`rentals.actions.${confirm.action}`) : ''}
        danger={confirm && DANGER_ACTIONS.includes(confirm.action)}
        busy={Boolean(busyId)}
        onConfirm={run}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
