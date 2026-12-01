import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { useForm } from '../hooks/useForm';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FormField, SubmitButton } from '../components/ui/FormField';
import { Alert } from '../components/ui/Feedback';
import { validateSignup, PASSWORD_RULES } from '../utils/validation';
import { authErrorMessage } from '../services/authService';

const INITIAL = { name: '', email: '', password: '', confirm: '' };

function PasswordChecklist({ password }) {
  const { t } = useI18n();
  return (
    <ul className="pw-rules" aria-label={t('auth.pwRulesAria')}>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <li key={rule.id} className={ok ? 'is-ok' : ''}>
            <span aria-hidden="true">{ok ? '✓' : '○'}</span> {t(rule.label)}
            <span className="visually-hidden"> {ok ? t('auth.met') : t('auth.notMet')}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function SignupPage() {
  const { t } = useI18n();
  useDocumentTitle(t('titles.signup'));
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
      notify('auth.created');
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      setSubmitting(false);
    }
  });

  return (
    <div className="auth-page container">
      <div className="auth-card card">
        <h1 className="h2">{t('auth.signupTitle')}</h1>
        <p className="muted">{t('auth.signupLead')}</p>
        <form onSubmit={onSubmit} noValidate className="form">
          <FormField label={t('auth.name')} name="name" autoComplete="name" value={values.name} onChange={handleChange} onBlur={handleBlur} error={errors.name} required />
          <FormField label={t('auth.email')} type="email" name="email" autoComplete="email" value={values.email} onChange={handleChange} onBlur={handleBlur} error={errors.email} required />
          <FormField label={t('auth.password')} type="password" name="password" autoComplete="new-password" value={values.password} onChange={handleChange} onBlur={handleBlur} error={errors.password} required />
          <PasswordChecklist password={values.password} />
          <FormField label={t('auth.confirm')} type="password" name="confirm" autoComplete="new-password" value={values.confirm} onChange={handleChange} onBlur={handleBlur} error={errors.confirm} required />
          {error && <Alert type="error">{error}</Alert>}
          <SubmitButton loading={submitting} loadingText={t('auth.creating')} className="btn btn--primary btn--block">
            {t('auth.signupBtn')}
          </SubmitButton>
        </form>
        <p className="auth-card__switch">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" state={location.state}>
            {t('auth.loginLink')}
          </Link>
        </p>
      </div>
    </div>
  );
}
