import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useForm } from '../hooks/useForm';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FormField, SubmitButton } from '../components/ui/FormField';
import { Alert } from '../components/ui/Feedback';
import { validateLogin } from '../utils/validation';
import { authErrorMessage } from '../services/authService';

const INITIAL = { email: '', password: '' };

export default function LoginPage() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';
  const { values, errors, handleChange, handleBlur, handleSubmit } = useForm(INITIAL, validateLogin);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = handleSubmit(async (v) => {
    setSubmitting(true);
    setError(null);
    try {
      const user = await login({ email: v.email.trim(), password: v.password });
      notify(`Welcome back, ${user.displayName || 'neighbour'}!`);
      navigate(from, { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      setSubmitting(false);
    }
  });

  return (
    <div className="auth-page container">
      <div className="auth-card card">
        <h1 className="h2">Log in</h1>
        <p className="muted">Welcome back! Your projects and saved tools are waiting.</p>
        {location.state?.from && <Alert type="info">Please log in to continue to that page.</Alert>}
        <form onSubmit={onSubmit} noValidate className="form">
          <FormField label="Email" type="email" name="email" autoComplete="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={errors.email} required />
          <FormField label="Password" type="password" name="password" autoComplete="current-password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={errors.password} required />
          {error && <Alert type="error">{error}</Alert>}
          <SubmitButton loading={submitting} loadingText="Logging in…" className="btn btn--primary btn--block">
            Log in
          </SubmitButton>
        </form>
        <p className="auth-card__switch">
          New here? <Link to="/signup" state={location.state}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}
