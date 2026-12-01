import { useMemo, useState } from 'react';
import { useForm } from '../../hooks/useForm';
import { FormField, SubmitButton } from '../ui/FormField';
import { Alert } from '../ui/Feedback';
import { validateProject } from '../../utils/validation';
import { PROJECT_TYPES, PROJECT_STATUSES } from '../../services/models';
import { todayISO, addDays } from '../../utils/dates';
import { dataErrorMessage } from '../../services/firestoreHelpers';

const emptyProject = () => ({
  title: '',
  description: '',
  type: 'renovation',
  status: 'planned',
  startDate: todayISO(),
  endDate: addDays(todayISO(), 14),
  budget: '150',
});

/** Reusable create/edit form for projects. */
export function ProjectForm({ initial, onSubmit, onCancel, submitText = 'Save project' }) {
  const initialValues = useMemo(
    () => (initial ? { ...initial, budget: String(initial.budget), description: initial.description || '' } : emptyProject()),
    [initial],
  );
  const { values, errors, handleChange, handleBlur, handleSubmit } = useForm(initialValues, validateProject);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = handleSubmit(async (v) => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(v);
    } catch (e) {
      setError(dataErrorMessage(e));
      setSaving(false);
    }
  });

  const spentWarning = initial && Number(values.budget) < (initial.spent || 0);

  return (
    <form onSubmit={submit} noValidate className="form">
      <FormField label="Title" name="title" value={values.title} onChange={handleChange} onBlur={handleBlur} error={errors.title} required maxLength={60} placeholder="e.g. Repaint the balcony" />
      <FormField
        as="textarea"
        label="Description"
        name="description"
        value={values.description}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.description}
        rows={3}
        hint={`${values.description.length}/500`}
      />
      <div className="form-row">
        <FormField as="select" label="Type" name="type" value={values.type} onChange={handleChange} error={errors.type} required>
          {PROJECT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </FormField>
        <FormField as="select" label="Status" name="status" value={values.status} onChange={handleChange} error={errors.status} required>
          {PROJECT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </FormField>
      </div>
      <div className="form-row">
        <FormField type="date" label="Start" name="startDate" value={values.startDate} onChange={handleChange} onBlur={handleBlur} error={errors.startDate} required />
        <FormField type="date" label="Deadline" name="endDate" value={values.endDate} min={values.startDate} onChange={handleChange} onBlur={handleBlur} error={errors.endDate} required />
      </div>
      <FormField
        type="number"
        label="Tool budget ($)"
        name="budget"
        min="1"
        step="1"
        inputMode="decimal"
        value={values.budget}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.budget}
        hint="How much you plan to spend on tool rentals."
        required
      />
      {spentWarning && <Alert type="warning">You have already spent more than this budget on rentals.</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      <div className="form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        <SubmitButton loading={saving}>{submitText}</SubmitButton>
      </div>
    </form>
  );
}
