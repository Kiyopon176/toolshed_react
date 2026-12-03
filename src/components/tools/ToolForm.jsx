import { useMemo, useState } from 'react';
import { useForm } from '../../hooks/useForm';
import { useI18n } from '../../i18n/I18nContext';
import { FormField, SubmitButton } from '../ui/FormField';
import { Alert } from '../ui/Feedback';
import { validateTool } from '../../utils/validation';
import { priceTierOf } from '../../utils/toolText';
import { CATEGORIES, CONDITIONS, POWER_SOURCES, DISTRICTS } from '../../services/models';
import { dataErrorMessage } from '../../services/firestoreHelpers';

const EMPTY = {
  name: '',
  brand: '',
  model: '',
  category: 'drills',
  description: '',
  features: '',
  pricePerDay: '8',
  deposit: '40',
  condition: 'good',
  powerSource: 'corded',
  district: 'Almaly',
  deliveryAvailable: false,
  minRentalDays: '1',
  weightKg: '2',
};

/** Create / edit a tool listing. */
export function ToolForm({ initial, defaultDistrict, onSubmit, onCancel, submitText }) {
  const { t, tEnum } = useI18n();
  const initialValues = useMemo(() => {
    if (!initial) return { ...EMPTY, district: defaultDistrict || EMPTY.district };
    return {
      ...EMPTY,
      ...initial,
      model: initial.model === '—' ? '' : initial.model || '',
      features: (initial.features || []).join(', '),
      pricePerDay: String(initial.pricePerDay),
      deposit: String(initial.deposit),
      minRentalDays: String(initial.minRentalDays),
      weightKg: String(initial.weightKg),
    };
  }, [initial, defaultDistrict]);
  const { values, errors, handleChange, handleBlur, handleSubmit } = useForm(initialValues, validateTool);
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

  const price = Number(values.pricePerDay);
  const field = (name) => ({ name, value: values[name], onChange: handleChange, onBlur: handleBlur, error: errors[name] });

  return (
    <form onSubmit={submit} noValidate className="form">
      <div className="form-row">
        <FormField label={t('toolForm.name')} placeholder={t('toolForm.namePlaceholder')} maxLength={60} required {...field('name')} />
        <FormField label={t('toolForm.brand')} placeholder="Bosch" maxLength={30} required {...field('brand')} />
      </div>
      <div className="form-row">
        <FormField as="select" label={t('toolForm.category')} required {...field('category')}>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.icon} {tEnum('category', c.value)}
            </option>
          ))}
        </FormField>
        <FormField label={t('toolForm.model')} placeholder="GSB 18V" maxLength={30} {...field('model')} />
      </div>
      <FormField as="textarea" label={t('toolForm.description')} rows={3} hint={`${values.description.length}/600`} required {...field('description')} />
      <FormField label={t('toolForm.features')} placeholder={t('toolForm.featuresPlaceholder')} hint={t('toolForm.featuresHint')} {...field('features')} />
      <div className="form-row form-row--3">
        <FormField
          type="number"
          label={t('toolForm.price')}
          min="1"
          step="0.5"
          inputMode="decimal"
          hint={price > 0 ? tEnum('tier', priceTierOf(price)) : undefined}
          required
          {...field('pricePerDay')}
        />
        <FormField type="number" label={t('toolForm.deposit')} min="0" step="5" inputMode="decimal" required {...field('deposit')} />
        <FormField type="number" label={t('toolForm.minDays')} min="1" max="14" step="1" required {...field('minRentalDays')} />
      </div>
      <div className="form-row form-row--3">
        <FormField as="select" label={t('toolForm.condition')} {...field('condition')}>
          {CONDITIONS.map((v) => (
            <option key={v} value={v}>
              {tEnum('condition', v)}
            </option>
          ))}
        </FormField>
        <FormField as="select" label={t('toolForm.power')} {...field('powerSource')}>
          {POWER_SOURCES.map((v) => (
            <option key={v} value={v}>
              {tEnum('power', v)}
            </option>
          ))}
        </FormField>
        <FormField type="number" label={t('toolForm.weight')} min="0.1" step="0.1" inputMode="decimal" required {...field('weightKg')} />
      </div>
      <div className="form-row">
        <FormField as="select" label={t('toolForm.district')} {...field('district')}>
          {DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </FormField>
        <label className="checkbox form-checkbox">
          <input type="checkbox" name="deliveryAvailable" checked={values.deliveryAvailable} onChange={handleChange} />
          <span>{t('tools.delivery')}</span>
        </label>
      </div>
      {error && <Alert type="error">{error}</Alert>}
      <div className="form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={saving}>
            {t('common.cancel')}
          </button>
        )}
        <SubmitButton loading={saving}>{submitText || t('toolForm.save')}</SubmitButton>
      </div>
    </form>
  );
}
