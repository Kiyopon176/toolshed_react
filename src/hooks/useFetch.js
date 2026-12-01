import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Generic data-fetching hook with loading / error / data states.
 *
 * - `deps` decide when to refetch; unchanged deps → no new request.
 * - Every request gets an id; only the latest request may write to state, so a
 *   slow, out-of-order response can never overwrite newer results (race-condition safe).
 * - Previous data is kept while a new request is loading (smooth pagination).
 *
 * @template T
 * @param {() => Promise<T>} fetcher
 * @param {any[]} deps
 * @param {{ enabled?: boolean }} [options]
 */
export function useFetch(fetcher, deps, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(() => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(() => fetcherRef.current())
      .then(
        (data) => {
          if (id === requestId.current) setState({ data, error: null, loading: false });
        },
        (error) => {
          if (id === requestId.current) setState((s) => ({ data: s.data, error, loading: false }));
        },
      );
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    run();
    // Invalidate the in-flight request when deps change or the component unmounts.
    return () => {
      requestId.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, run, ...deps]);

  /** Lets callers update cached data after a mutation without refetching. */
  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload: run, setData };
}
