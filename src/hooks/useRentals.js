import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from './useFetch';
import * as api from '../services/rentalsService';
import { rentalPhase, lateFeeFor } from '../utils/rentalLogic';

/** Maps "role.action" to the service call. */
const ACTIONS = {
  renter: { cancel: api.cancelRental, confirmReceipt: api.confirmReceipt, markReturned: api.markReturned },
  owner: { approve: api.approveRental, reject: api.rejectRental, handOver: api.handOver, confirmReturn: api.confirmReturn },
};

/**
 * Shared business-logic hook for both sides of a rental.
 * Adds derived fields (phase, pending late fee) and runs handshake actions,
 * updating the local list after each step without refetching.
 */
function useRentalActions(role, source, onChange) {
  const [busyId, setBusyId] = useState(null);
  const { setData } = source;

  const items = useMemo(
    () =>
      (source.data?.items || []).map((r) => ({
        ...r,
        phase: rentalPhase(r),
        pendingLateFee: lateFeeFor(r, r.returnedOn || undefined),
      })),
    [source.data],
  );

  const run = useCallback(
    async (action, rental) => {
      setBusyId(rental.id);
      try {
        const updated = await ACTIONS[role][action](rental);
        setData((d) => ({ ...d, items: d.items.map((r) => (r.id === rental.id ? updated : r)) }));
        onChange?.(updated, action);
        return updated;
      } finally {
        setBusyId(null);
      }
    },
    [role, setData, onChange],
  );

  return { items, busyId, run };
}

/** Rentals where I am the renter (profile, project page). Pass `initial` to reuse an already loaded list. */
export function useRentals({ initial, onChange } = {}) {
  const { user } = useAuth();
  const uid = user?.uid;
  const fetched = useFetch(() => api.listRentals(uid), [uid], { enabled: Boolean(uid) && !initial });
  const source = initial ?? fetched;
  const { items, busyId, run } = useRentalActions('renter', source, onChange);
  return { rentals: items, loading: source.loading, error: source.error, reload: source.reload, busyId, run };
}

/** Rentals of my tools — what neighbours requested from me. */
export function useOwnerRentals({ onChange } = {}) {
  const { user } = useAuth();
  const uid = user?.uid;
  const source = useFetch(() => api.listOwnerRentals(uid), [uid], { enabled: Boolean(uid) });
  const { items, busyId, run } = useRentalActions('owner', source, onChange);
  const needsAction = useMemo(() => items.filter((r) => ['requested', 'approved', 'returning'].includes(r.status)).length, [items]);
  return { rentals: items, loading: source.loading, error: source.error, reload: source.reload, busyId, run, needsAction };
}
