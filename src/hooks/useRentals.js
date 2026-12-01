import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from './useFetch';
import { listRentals, returnTool, cancelRental } from '../services/rentalsService';
import { rentalPhase, lateFeeFor } from '../utils/rentalLogic';

/**
 * Business-logic hook for the user's rentals: list, filter by phase,
 * return a tool (with late fee) and cancel an upcoming rental.
 * `onChange` lets a parent (e.g. a project page) refresh related data.
 */
export function useRentals({ initial, onChange } = {}) {
  const { user } = useAuth();
  const uid = user?.uid;
  const fetched = useFetch(() => listRentals(uid), [uid], { enabled: Boolean(uid) && !initial });
  const source = initial ?? fetched;
  const [busyId, setBusyId] = useState(null);

  const items = useMemo(
    () => (source.data?.items || []).map((r) => ({ ...r, phase: rentalPhase(r), pendingLateFee: lateFeeFor(r) })),
    [source.data],
  );

  const apply = useCallback(
    async (rental, action) => {
      setBusyId(rental.id);
      try {
        const updated = await action(uid, rental);
        source.setData((d) => ({ ...d, items: d.items.map((r) => (r.id === rental.id ? updated : r)) }));
        onChange?.(updated);
        return updated;
      } finally {
        setBusyId(null);
      }
    },
    [uid, source, onChange],
  );

  const returnRental = useCallback((rental) => apply(rental, returnTool), [apply]);
  const cancel = useCallback((rental) => apply(rental, cancelRental), [apply]);

  return { rentals: items, loading: source.loading, error: source.error, reload: source.reload, busyId, returnRental, cancel };
}
