import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { initialsOf } from '../../utils/format';

const navClass = ({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`;

export function Header() {
  const { user, isAuthenticated, initializing, logout } = useAuth();
  const { favorites } = useFavorites();
  const { notify } = useToast();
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
      notify('You have been signed out.', 'info');
    } catch {
      notify('Could not sign out. Try again.', 'error');
    }
  };

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="brand" aria-label="ToolShed home">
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
          <span className="visually-hidden">Menu</span>
          <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
        </button>

        <nav id="main-nav" className={`nav${menuOpen ? ' is-open' : ''}`} aria-label="Main">
          <NavLink to="/tools" className={navClass}>
            Browse tools
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/projects" className={navClass}>
                My projects
              </NavLink>
              <NavLink to="/dashboard" className={navClass}>
                Dashboard
              </NavLink>
            </>
          )}
          <NavLink to="/about" className={navClass}>
            About
          </NavLink>

          <div className="nav__account">
            {initializing ? (
              <span className="spinner spinner--sm" aria-label="Checking session" />
            ) : isAuthenticated ? (
              <>
                <NavLink to="/profile" className="user-chip" title={user.email}>
                  <span className="avatar" aria-hidden="true">
                    {initialsOf(user.displayName)}
                  </span>
                  <span className="user-chip__name">{user.displayName}</span>
                  {favorites.length > 0 && (
                    <span className="badge badge--accent" aria-label={`${favorites.length} saved tools`}>
                      ♥ {favorites.length}
                    </span>
                  )}
                </NavLink>
                <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>
                  Log in
                </NavLink>
                <Link to="/signup" className="btn btn--primary btn--sm">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
