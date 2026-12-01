import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from './useFetch';
import { listRentals } from '../services/rentalsService';
import { listProjects } from '../services/projectsService';
import { getCatalogBreakdown } from '../services/toolsService';
import { computeDashboardStats, filterByPeriod } from '../services/statsService';

/** Loads the user's data once; statistics are recomputed (memoised) when the period changes. */
export function useDashboard(period) {
  const { user } = useAuth();
  const uid = user?.uid;
  const data = useFetch(
    async () => {
      const [rentals, projects] = await Promise.all([listRentals(uid), listProjects(uid)]);
      return { rentals: rentals.items, projects: projects.items };
    },
    [uid],
    { enabled: Boolean(uid) },
  );
  const catalog = useFetch(() => getCatalogBreakdown(), []);

  const stats = useMemo(() => {
    if (!data.data) return null;
    return computeDashboardStats({
      rentals: filterByPeriod(data.data.rentals, period),
      projects: data.data.projects,
    });
  }, [data.data, period]);

  return { stats, loading: data.loading, error: data.error, reload: data.reload, catalog };
}
