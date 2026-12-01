import { useCallback } from 'react';
import { useFetch } from './useFetch';
import { listTools, getTool, getFeaturedTools, invalidateToolsCache } from '../services/toolsService';
import { getToolBookings } from '../services/rentalsService';

/** Paginated, filtered tools list. Refetches only when the canonical params change. */
export function useTools(params) {
  const key = JSON.stringify(params);
  const result = useFetch(() => listTools(params), [key]);
  const { reload } = result;
  const refresh = useCallback(() => {
    invalidateToolsCache();
    reload();
  }, [reload]);
  return { ...result, refresh };
}

/** Single tool details (separate request from the list). */
export function useTool(toolId) {
  return useFetch(() => getTool(toolId), [toolId], { enabled: Boolean(toolId) });
}

export function useFeaturedTools(count = 4) {
  return useFetch(() => getFeaturedTools(count), [count]);
}

/** Public booking calendar of a tool. */
export function useToolBookings(toolId) {
  return useFetch(() => getToolBookings(toolId), [toolId], { enabled: Boolean(toolId) });
}
