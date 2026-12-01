import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/ui/Feedback';

/** Layout route: renders children only for signed-in users, otherwise redirects to /login. */
export function ProtectedRoute() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <PageLoader label="Checking your session…" />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

/** Login / signup are only for guests; signed-in users are sent on to where they came from. */
export function GuestOnlyRoute() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <PageLoader label="Checking your session…" />;
  if (isAuthenticated) return <Navigate to={location.state?.from || '/dashboard'} replace />;
  return <Outlet />;
}
