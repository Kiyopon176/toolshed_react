import { useCallback, useMemo, useState } from 'react';

/**
 * Small reusable form hook: values, per-field validation, touched state and submit handling.
 * @param {object} initialValues
 * @param {(values) => Record<string,string>} validate  returns { field: errorMessage }
 */
export function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validate(values), [values, validate]);
  const isValid = Object.keys(errors).length === 0;

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  }, []);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
  }, []);

  /** Errors are only shown after the user touched the field or tried to submit. */
  const visibleErrors = useMemo(() => {
    const out = {};
    Object.entries(errors).forEach(([k, msg]) => {
      if (submitted || touched[k]) out[k] = msg;
    });
    return out;
  }, [errors, touched, submitted]);

  const handleSubmit = useCallback(
    (onValid) => (e) => {
      e?.preventDefault();
      setSubmitted(true);
      if (isValid) return onValid(values);
      return undefined;
    },
    [isValid, values],
  );

  const reset = useCallback((next = initialValues) => {
    setValues(next);
    setTouched({});
    setSubmitted(false);
  }, [initialValues]);

  return { values, setValues, errors: visibleErrors, isValid, handleChange, handleBlur, handleSubmit, reset };
}
