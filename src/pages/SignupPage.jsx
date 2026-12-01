import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useForm } from '../hooks/useForm';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FormField, SubmitButton } from '../components/ui/FormField';
import { Alert } from '../components/ui/Feedback';
import { validateSignup } from '../utils/validation';
import { authErrorMessage } from '../services/authService';

const INITIAL = { name: '', email: '', password: '', confirm: '' };

function PasswordChecklist({ password }) {
  const rules = [
    { ok: password.length >= 8, text: 'At least 8 characters' },
    { ok: /\d/.test(password), text: 'One number' },
    { ok: /[^A-Za-z0-9]/.test(password), text: 'One special character (!@#$…)' },
  ];
  return (
    <ul className="pw-rules" aria-label="Password requirements">
      {rules.map((r) => (
        <li key={r.text} className={r.ok ? 'is-ok' : ''}>
          <span aria-hidden="true">{r.ok ? '✓' : '○'}</span> {r.text}
          <span className="visually-hidden">{r.ok ? ' (met)' : ' (not met)'}</span>
        </li>
      ))}
    </ul>
  );
}

export default function SignupPage() {
  useDocumentTitle('Sign up');
  const { signup } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { values, errors, handleChange, handleBlur, handleSubmit } = useForm(INITIAL, validateSignup);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = handleSubmit(async (v) => {
    setSubmitting(true);
    setError(null);
    try {
      await signup({ name: v.name.trim(), email: v.email.trim(), password: v.password });
      notify('Account created — welcome to ToolShed!');
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      setSubmitting(false);
    }
  });

  return (
    <div className="auth-page container">
      <div className="auth-card card">
        <h1 className="h2">Create your account</h1>
        <p className="muted">Rent tools from neighbours and keep every project on budget.</p>
        <form onSubmit={onSubmit} noValidate className="form">
          <FormField label="Name" name="name" autoComplete="name" value={values.name} onChange={handleChange} onBlur={handleBlur} error={errors.name} required />
          <FormField label="Email" type="email" name="email" autoComplete="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={errors.email} required />
          <FormField label="Password" type="password" name="password" autoComplete="new-password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={errors.password} required />
          <PasswordChecklist password={values.password} />
          <FormField label="Confirm password" type="password" name="confirm" autoComplete="new-password" value={values.confirm} onChange={handleChange} onBlur={handleBlur} error={errors.confirm} required />
          {error && <Alert type="error">{error}</Alert>}
          <SubmitButton loading={submitting} loadingText="Creating account…" className="btn btn--primary btn--block">
            Sign up
          </SubmitButton>
        </form>
        <p className="auth-card__switch">
          Already have an account? <Link to="/login" state={location.state}>Log in</Link>
        </p>
      </div>
    </div>
  );
}
