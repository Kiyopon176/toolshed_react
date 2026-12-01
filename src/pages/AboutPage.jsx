import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useI18n } from '../i18n/I18nContext';

export default function AboutPage() {
  const { t } = useI18n();
  useDocumentTitle(t('titles.about'));
  return (
    <div className="container narrow prose">
      <h1>{t('about.title')}</h1>
      <p className="lead">{t('about.lead')}</p>

      <h2>{t('about.howTitle')}</h2>
      <ul className="feature-list">
        {['tools', 'projects', 'rentals', 'saved'].map((k) => (
          <li key={k}>
            <strong>{t(`about.${k}Name`)}</strong> {t(`about.${k}`)}
          </li>
        ))}
      </ul>

      <h2>{t('about.offlineTitle')}</h2>
      <p>
        {t('about.offlineText')} <Link to="/offline">{t('about.offlineLink')}</Link>.
      </p>

      <h2>{t('about.builtTitle')}</h2>
      <p>{t('about.built')}</p>

      <p>
        <Link to="/tools" className="btn btn--primary">
          {t('about.start')}
        </Link>
      </p>
    </div>
  );
}
