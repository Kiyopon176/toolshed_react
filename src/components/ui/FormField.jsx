import { useId } from 'react';
import { useI18n } from '../../i18n/I18nContext';

/**
 * Accessible form field wrapper: label, control, hint and error message
 * linked with aria-describedby / aria-invalid.
 * `as` can be "input" (default), "select" or "textarea".
 * `error` may be an i18n key or { key, params } descriptor — it is translated here.
 */
export function FormField({ label, error, hint, as = 'input', children, className = '', ...props }) {
  const id = useId();
  const { t } = useI18n();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const Control = as;
  const controlProps = {
    id,
    className: `input${error ? ' input--invalid' : ''}`,
    'aria-invalid': Boolean(error) || undefined,
    'aria-describedby': describedBy,
    ...props,
  };

  return (
    <div className={`field ${className}`}>
      <label htmlFor={id} className="field__label">
        {label}
        {props.required && <span aria-hidden="true"> *</span>}
      </label>
      {as === 'select' ? <select {...controlProps}>{children}</select> : <Control {...controlProps} />}
      {hint && !error && (
        <small id={`${id}-hint`} className="field__hint">
          {hint}
        </small>
      )}
      {error && (
        <small id={`${id}-error`} className="field__error">
          {t(error)}
        </small>
      )}
    </div>
  );
}

export function SubmitButton({ loading, children, loadingText, className = 'btn btn--primary', ...props }) {
  const { t } = useI18n();
  return (
    <button type="submit" className={className} disabled={loading || props.disabled} aria-busy={loading} {...props}>
      {loading ? (
        <>
          <span className="spinner spinner--sm" aria-hidden="true" /> {loadingText || t('common.saving')}
        </>
      ) : (
        children
      )}
    </button>
  );
}
