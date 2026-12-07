import { useCallback, useEffect, useState } from 'react';

export const emptyPage = { page: 1, totalPages: 1, limit: 10, total: 0 };

export default function useListQuery(load) {
  const [cursor, setCursor] = useState(null);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(true);
  const page = cursor?.load === load ? cursor.page : 1;
  const setPage = (next) => { if (next !== page) setCursor({ load, page: next }); };
  const refresh = useCallback(() => setRevision((current) => current + 1), []);

  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const { signal } = controller;
    setPending(true);
    setError(null);

    // Skip the discarded effect during React's development remount.
    queueMicrotask(async () => {
      if (signal.aborted) return;
      try {
        const result = await load(page, signal);
        if (signal.aborted) return;
        const lastPage = Math.max(1, result.meta?.totalPages ?? page);
        if (page > lastPage) setCursor({ load, page: lastPage });
        else setData(result);
      } catch (failure) {
        if (!signal.aborted) setError(failure);
      } finally {
        if (!signal.aborted) setPending(false);
      }
    });
    return () => controller.abort();
  }, [load, page, revision]);

  return { data, setData, error, setError, pending: Boolean(load) && pending, initialLoading: Boolean(load) && !data && pending, setPage, refresh };
}
