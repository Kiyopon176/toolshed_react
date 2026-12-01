import { useMemo, useState } from 'react';
import { useForm } from '../../hooks/useForm';
import { useI18n } from '../../i18n/I18nContext';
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
export function ProjectForm({ initial, onSubmit, onCancel, submitText }) {
  const { t, tEnum } = useI18n();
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
      <FormField
        label={t('projectForm.title')}
        name="title"
        value={values.title}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.title}
        required
        maxLength={60}
        placeholder={t('projectForm.titlePlaceholder')}
      />
      <FormField
        as="textarea"
        label={t('projectForm.description')}
        name="description"
        value={values.description}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.description}
        rows={3}
        hint={`${values.description.length}/500`}
      />
      <div className="form-row">
        <FormField as="select" label={t('projectForm.type')} name="type" value={values.type} onChange={handleChange} error={errors.type} required>
          {PROJECT_TYPES.map((v) => (
            <option key={v} value={v}>
              {tEnum('projectType', v)}
            </option>
          ))}
        </FormField>
        <FormField as="select" label={t('projectForm.status')} name="status" value={values.status} onChange={handleChange} error={errors.status} required>
          {PROJECT_STATUSES.map((v) => (
            <option key={v} value={v}>
              {tEnum('projectStatus', v)}
            </option>
          ))}
        </FormField>
      </div>
      <div className="form-row">
        <FormField type="date" label={t('projectForm.start')} name="startDate" value={values.startDate} onChange={handleChange} onBlur={handleBlur} error={errors.startDate} required />
        <FormField type="date" label={t('projectForm.deadline')} name="endDate" value={values.endDate} min={values.startDate} onChange={handleChange} onBlur={handleBlur} error={errors.endDate} required />
      </div>
      <FormField
        type="number"
        label={t('projectForm.budget')}
        name="budget"
        min="1"
        step="1"
        inputMode="decimal"
        value={values.budget}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.budget}
        hint={t('projectForm.budgetHint')}
        required
      />
      {spentWarning && <Alert type="warning">projectForm.spentWarning</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      <div className="form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={saving}>
            {t('common.cancel')}
          </button>
        )}
        <SubmitButton loading={saving}>{submitText || t('projectForm.save')}</SubmitButton>
      </div>
    </form>
  );
}
