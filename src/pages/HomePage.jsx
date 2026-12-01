import { Link } from 'react-router-dom';
import { useFeaturedTools } from '../hooks/useTools';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ToolGrid } from '../components/tools/ToolCard';
import { SkeletonGrid, ErrorState } from '../components/ui/Feedback';
import { CATEGORIES } from '../services/models';

const STEPS = [
  { icon: '🗂️', title: 'Plan a project', text: 'Create a project — “Fix the fence”, “Spring garden” — and set a tool budget.' },
  { icon: '🔍', title: 'Find a tool nearby', text: 'Search 120+ tools listed by neighbours across six districts of the city.' },
  { icon: '📅', title: 'Book the dates', text: 'We check availability, apply long-rental discounts and keep you within budget.' },
  { icon: '🔁', title: 'Return & track', text: 'Return on time to avoid late fees and see your spending on the dashboard.' },
];

export default function HomePage() {
  useDocumentTitle('');
  const { isAuthenticated, user } = useAuth();
  const featured = useFeaturedTools(4);

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <p className="eyebrow">Neighbour-to-neighbour tool rental</p>
            <h1 className="hero__title">
              Borrow the drill.
              <br />
              <span>Skip the store.</span>
            </h1>
            <p className="hero__lead">
              ToolShed connects your home projects with the tools already sitting in your neighbours&apos; garages. Rent by the
              day, stay on budget, return when you&apos;re done.
            </p>
            <div className="hero__actions">
              <Link to="/tools" className="btn btn--primary btn--lg">
                Browse tools
              </Link>
              {isAuthenticated ? (
                <Link to="/projects" className="btn btn--secondary btn--lg">
                  My projects
                </Link>
              ) : (
                <Link to="/signup" className="btn btn--secondary btn--lg">
                  Create account
                </Link>
              )}
            </div>
            {isAuthenticated && <p className="muted">Welcome back, {user.displayName} 👋</p>}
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
        <h2 className="section__title">Browse by category</h2>
        <ul className="category-grid">
          {CATEGORIES.map((c) => (
            <li key={c.value}>
              <Link to={`/tools?category=${c.value}`} className="category-tile">
                <span className="category-tile__icon" aria-hidden="true">
                  {c.icon}
                </span>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section container">
        <div className="section__head">
          <h2 className="section__title">Top-rated by neighbours</h2>
          <Link to="/tools?sort=rating-desc">See all →</Link>
        </div>
        {featured.loading && !featured.data && <SkeletonGrid count={4} />}
        {featured.error && <ErrorState error={featured.error} onRetry={featured.reload} />}
        {featured.data && <ToolGrid tools={featured.data.items} />}
      </section>

      <section className="section container">
        <h2 className="section__title">How it works</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card step">
              <span className="step__num">{i + 1}</span>
              <span className="step__icon" aria-hidden="true">
                {s.icon}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
