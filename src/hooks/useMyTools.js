import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from './useFetch';
import { listMyTools, createTool, updateTool, deleteTool } from '../services/toolsService';

/** CRUD for the tools I list for rent. The local list is updated after each mutation. */
export function useMyTools() {
  const { user } = useAuth();
  const uid = user?.uid;
  const { data, loading, error, reload, setData } = useFetch(() => listMyTools(uid), [uid], { enabled: Boolean(uid) });

  const create = useCallback(
    async (values) => {
      const tool = await createTool(user, values);
      setData((d) => ({ ...d, items: [tool, ...(d?.items || []).filter((t) => t.id !== tool.id)] }));
      return tool;
    },
    [user, setData],
  );

  const update = useCallback(
    async (id, values) => {
      const changes = await updateTool(id, values);
      setData((d) => ({ ...d, items: d.items.map((t) => (t.id === id ? { ...t, ...changes } : t)) }));
    },
    [setData],
  );

  const remove = useCallback(
    async (id) => {
      await deleteTool(uid, id);
      setData((d) => ({ ...d, items: d.items.filter((t) => t.id !== id) }));
    },
    [uid, setData],
  );

  return { tools: data?.items || [], fromCache: data?.fromCache, loading, error, reload, create, update, remove };
}
