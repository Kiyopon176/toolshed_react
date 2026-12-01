import { useId } from 'react';

/**
 * Accessible form field wrapper: label, control, hint and error message
 * linked with aria-describedby / aria-invalid.
 * `as` can be "input" (default), "select" or "textarea".
 */
export function FormField({ label, error, hint, as = 'input', children, className = '', ...props }) {
  const id = useId();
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
          {error}
        </small>
      )}
    </div>
  );
}

export function SubmitButton({ loading, children, loadingText = 'Saving…', className = 'btn btn--primary', ...props }) {
  return (
    <button type="submit" className={className} disabled={loading || props.disabled} aria-busy={loading} {...props}>
      {loading ? (
        <>
          <span className="spinner spinner--sm" aria-hidden="true" /> {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
