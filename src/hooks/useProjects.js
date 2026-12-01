import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from './useFetch';
import { listProjects, getProject, createProject, updateProject, deleteProject } from '../services/projectsService';
import { listProjectRentals } from '../services/rentalsService';

/** CRUD for the user's projects (secondary entity). Local list is updated after each mutation. */
export function useProjects() {
  const { user } = useAuth();
  const uid = user?.uid;
  const { data, loading, error, reload, setData } = useFetch(() => listProjects(uid), [uid], { enabled: Boolean(uid) });

  const create = useCallback(
    async (values) => {
      const project = await createProject(uid, values);
      // De-duplicate: a list request that finished after the write may already contain the new project.
      setData((d) => ({ ...d, items: [project, ...(d?.items || []).filter((p) => p.id !== project.id)] }));
      return project;
    },
    [uid, setData],
  );

  const update = useCallback(
    async (id, values) => {
      const changes = await updateProject(uid, id, values);
      setData((d) => ({ ...d, items: d.items.map((p) => (p.id === id ? { ...p, ...changes } : p)) }));
    },
    [uid, setData],
  );

  const remove = useCallback(
    async (id) => {
      await deleteProject(uid, id);
      setData((d) => ({ ...d, items: d.items.filter((p) => p.id !== id) }));
    },
    [uid, setData],
  );

  return { projects: data?.items || [], fromCache: data?.fromCache, loading, error, reload, create, update, remove };
}

/** One project with its rentals. */
export function useProject(projectId) {
  const { user } = useAuth();
  const uid = user?.uid;
  const project = useFetch(() => getProject(uid, projectId), [uid, projectId], { enabled: Boolean(uid && projectId) });
  const rentals = useFetch(() => listProjectRentals(uid, projectId), [uid, projectId], {
    enabled: Boolean(uid && projectId),
  });

  const save = useCallback(
    async (values) => {
      const changes = await updateProject(uid, projectId, values);
      project.setData((p) => ({ ...p, ...changes }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid, projectId, project.setData],
  );

  const remove = useCallback(() => deleteProject(uid, projectId), [uid, projectId]);

  return { project, rentals, save, remove };
}
