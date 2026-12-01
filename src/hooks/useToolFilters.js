import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { normalizeToolParams } from '../services/toolsService';

const FILTER_KEYS = ['q', 'category', 'district', 'condition', 'power', 'tier', 'delivery', 'sort', 'page', 'pageSize'];
const DEFAULTS = normalizeToolParams({});

/**
 * Keeps search, filters, sorting and pagination in the URL (?q=&category=&page=…),
 * so they survive refresh, can be shared, and work with the browser back/forward buttons.
 */
export function useToolFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Canonical params derived from the URL — the URL is the single source of truth.
  const urlKey = searchParams.toString();
  const params = useMemo(() => {
    const raw = {};
    FILTER_KEYS.forEach((k) => {
      const v = searchParams.get(k);
      if (v != null) raw[k] = v;
    });
    return normalizeToolParams(raw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  /** Update one or more params. Any change other than `page` resets to page 1. */
  const update = useCallback(
    (changes, { replace = false } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) => {
            const isDefault = v === '' || v == null || String(v) === String(DEFAULTS[k]);
            if (isDefault) next.delete(k);
            else next.set(k, String(v));
          });
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  const reset = useCallback(() => setSearchParams({}), [setSearchParams]);

  const activeFilterCount = ['category', 'district', 'condition', 'power', 'tier', 'delivery'].filter((k) => params[k]).length;

  return { params, update, reset, activeFilterCount };
}
