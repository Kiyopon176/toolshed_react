import { Link } from 'react-router-dom';
import { useFeaturedTools } from '../hooks/useTools';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ToolGrid } from '../components/tools/ToolCard';
import { SkeletonGrid, ErrorState } from '../components/ui/Feedback';
import { CATEGORIES } from '../services/models';

const STEPS = [
  { id: 'plan', icon: '🗂️' },
  { id: 'find', icon: '🔍' },
  { id: 'book', icon: '📅' },
  { id: 'track', icon: '🔁' },
];

export default function HomePage() {
  const { t, tEnum } = useI18n();
  useDocumentTitle(t('titles.home'));
  const { isAuthenticated, user } = useAuth();
  const featured = useFeaturedTools(4);

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <p className="eyebrow">{t('home.eyebrow')}</p>
            <h1 className="hero__title">
              {t('home.title1')}
              <br />
              <span>{t('home.title2')}</span>
            </h1>
            <p className="hero__lead">{t('home.lead')}</p>
            <div className="hero__actions">
              <Link to="/tools" className="btn btn--primary btn--lg">
                {t('common.browseTools')}
              </Link>
              {isAuthenticated ? (
                <Link to="/projects" className="btn btn--secondary btn--lg">
                  {t('home.myProjects')}
                </Link>
              ) : (
                <Link to="/signup" className="btn btn--secondary btn--lg">
                  {t('home.createAccount')}
                </Link>
              )}
            </div>
            {isAuthenticated && <p className="muted">{t('home.welcome', { name: user.displayName })}</p>}
          </div>
          <div className="hero__art" aria-hidden="true">
            <div className="hero__bubble">🔨</div>
            <div className="hero__bubble hero__bubble--2">🪜</div>
            <div className="hero__bubble hero__bubble--3">🪚</div>
            <div className="hero__bubble hero__bubble--4">🌿</div>
          </div>
        </div>
      </section>

      <section className="section container">
        <h2 className="section__title">{t('home.byCategory')}</h2>
        <ul className="category-grid">
          {CATEGORIES.map((c) => (
            <li key={c.value}>
              <Link to={`/tools?category=${c.value}`} className="category-tile">
                <span className="category-tile__icon" aria-hidden="true">
                  {c.icon}
                </span>
                {tEnum('category', c.value)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section container">
        <div className="section__head">
          <h2 className="section__title">{t('home.topRated')}</h2>
          <Link to="/tools?sort=rating-desc">{t('home.seeAll')}</Link>
        </div>
        {featured.loading && !featured.data && <SkeletonGrid count={4} />}
        {featured.error && <ErrorState error={featured.error} onRetry={featured.reload} />}
        {featured.data && <ToolGrid tools={featured.data.items} />}
      </section>

      <section className="section container">
        <h2 className="section__title">{t('home.howItWorks')}</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.id} className="card step">
              <span className="step__num">{i + 1}</span>
              <span className="step__icon" aria-hidden="true">
                {s.icon}
              </span>
              <h3>{t(`home.steps.${s.id}.title`)}</h3>
              <p>{t(`home.steps.${s.id}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
