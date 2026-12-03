import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { requestRental } from '../services/rentalsService';
import { validateRental } from '../utils/rentalLogic';
import { todayISO, addDays } from '../utils/dates';
import { dataErrorMessage } from '../services/firestoreHelpers';
import { useI18n } from '../i18n/I18nContext';

/**
 * Business-logic hook behind the "Request to rent for a project" form (step 1 of the handshake).
 * Computes a live price quote and validation (availability, budget, min days)
 * and submits the rental operation.
 */
export function useRentTool({ tool, projects, bookings, onRented }) {
  const { user } = useAuth();
  const { lang } = useI18n(); // messages contain formatted dates/money → recompute on language change
  const [form, setForm] = useState(() => ({
    projectId: '',
    startDate: addDays(todayISO(), 1),
    endDate: addDays(todayISO(), Math.max(1, tool?.minRentalDays || 1)),
  }));
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState({ submitting: false, error: null, success: null });

  const project = useMemo(() => projects.find((p) => p.id === form.projectId) || null, [projects, form.projectId]);

  const validation = useMemo(
    () => validateRental({ tool, project, startDate: form.startDate, endDate: form.endDate, bookings, userId: user?.uid }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool, project, form.startDate, form.endDate, bookings, user?.uid, lang],
  );

  const setField = useCallback((name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setStatus((s) => ({ ...s, error: null, success: null }));
  }, []);

  const submit = useCallback(async () => {
    setTouched(true);
    if (!validation.isValid) return null;
    setStatus({ submitting: true, error: null, success: null });
    try {
      const rental = await requestRental({ user, tool, projectId: form.projectId, ...form });
      setStatus({ submitting: false, error: null, success: rental });
      setTouched(false);
      onRented?.(rental);
      return rental;
    } catch (e) {
      setStatus({ submitting: false, error: dataErrorMessage(e), success: null });
      return null;
    }
  }, [validation.isValid, user, tool, form, onRented]);

  return {
    form,
    setField,
    project,
    quote: validation.quote,
    errors: touched ? validation.errors : {},
    budgetError: validation.errors.budget,
    warnings: validation.warnings,
    isValid: validation.isValid,
    submit,
    ...status,
  };
}
