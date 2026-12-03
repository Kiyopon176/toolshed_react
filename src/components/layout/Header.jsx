import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { initialsOf } from '../../utils/format';

const navClass = ({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`;

export function Header() {
  const { user, isAuthenticated, initializing, logout } = useAuth();
  const { favorites } = useFavorites();
  const { notify } = useToast();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu after navigating.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    // Leave protected pages first, otherwise ProtectedRoute would bounce us to /login.
    navigate('/', { replace: true });
    try {
      await logout();
      notify('nav.signedOut', 'info');
    } catch {
      notify('nav.signOutFailed', 'error');
    }
  };

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="brand" aria-label={t('nav.homeAria')}>
          <span className="brand__mark" aria-hidden="true">
            🛠️
          </span>
          <span className="brand__name">ToolShed</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="visually-hidden">{t('nav.menu')}</span>
          <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
        </button>

        <nav id="main-nav" className={`nav${menuOpen ? ' is-open' : ''}`} aria-label={t('nav.main')}>
          <NavLink to="/tools" className={navClass}>
            {t('nav.browse')}
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/projects" className={navClass}>
                {t('nav.projects')}
              </NavLink>
              <NavLink to="/my-tools" className={navClass}>
                {t('nav.myTools')}
              </NavLink>
              <NavLink to="/dashboard" className={navClass}>
                {t('nav.dashboard')}
              </NavLink>
            </>
          )}
          <NavLink to="/about" className={navClass}>
            {t('nav.about')}
          </NavLink>

          <div className="nav__account">
            <ThemeToggle />
            <LanguageSwitcher />
            {initializing ? (
              <span className="spinner spinner--sm" aria-label={t('nav.checkingSession')} />
            ) : isAuthenticated ? (
              <>
                <NavLink to="/profile" className="user-chip" title={user.email}>
                  <span className="avatar" aria-hidden="true">
                    {initialsOf(user.displayName)}
                  </span>
                  <span className="user-chip__name">{user.displayName}</span>
                  {favorites.length > 0 && (
                    <span className="badge badge--accent" aria-label={t('nav.savedCount', { count: favorites.length })}>
                      ♥ {favorites.length}
                    </span>
                  )}
                </NavLink>
                <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>
                  {t('nav.login')}
                </NavLink>
                <Link to="/signup" className="btn btn--primary btn--sm">
                  {t('nav.signup')}
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
