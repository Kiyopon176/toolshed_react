import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useForm } from '../hooks/useForm';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FormField, SubmitButton } from '../components/ui/FormField';
import { Alert } from '../components/ui/Feedback';
import { validateLogin } from '../utils/validation';
import { authErrorMessage } from '../services/authService';

const INITIAL = { email: '', password: '' };

export default function LoginPage() {
  const { t } = useI18n();
  useDocumentTitle(t('titles.login'));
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
      notify({ key: 'auth.welcomeBack', params: { name: user.displayName || t('auth.neighbour') } });
      navigate(from, { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      setSubmitting(false);
    }
  });

  return (
    <div className="auth-page container">
      <div className="auth-card card">
        <h1 className="h2">{t('auth.loginTitle')}</h1>
        <p className="muted">{t('auth.loginLead')}</p>
        {location.state?.from && <Alert type="info">auth.loginRequired</Alert>}
        <form onSubmit={onSubmit} noValidate className="form">
          <FormField label={t('auth.email')} type="email" name="email" autoComplete="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={errors.email} required />
          <FormField label={t('auth.password')} type="password" name="password" autoComplete="current-password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={errors.password} required />
          {error && <Alert type="error">{error}</Alert>}
          <SubmitButton loading={submitting} loadingText={t('auth.loggingIn')} className="btn btn--primary btn--block">
            {t('auth.loginBtn')}
          </SubmitButton>
        </form>
        <p className="auth-card__switch">
          {t('auth.newHere')}{' '}
          <Link to="/signup" state={location.state}>
            {t('auth.createAccountLink')}
          </Link>
        </p>
      </div>
    </div>
  );
}
