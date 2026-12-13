import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage } from './api';

/**
 * Server-side listing whose filters, sort and page live in the URL,
 * so they survive refresh and the back button.
 */
export function useList<R>(path: string, defaultSort: string) {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<R | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  const sortBy = params.get('sortBy') ?? defaultSort;
  const order = params.get('order') === 'desc' ? 'desc' : 'asc';
  const query = new URLSearchParams(params);
  query.set('sortBy', sortBy);
  query.set('order', order);
  const url = `${path}?${query}`;

  useEffect(() => {
    const controller = new AbortController();
    // Short delay so typing in a filter does not send a request per keystroke.
    const timer = setTimeout(() => {
      api<R>(url, { signal: controller.signal })
        .then((result) => {
          setData(result);
          setError('');
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(errorMessage(e));
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, version]);

  const set = useCallback(
    (changes: Record<string, string>) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (!('page' in changes)) next.delete('page');
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return {
    data,
    error,
    sortBy,
    order: order as 'asc' | 'desc',
    filter: (key: string) => params.get(key) ?? '',
    set,
    toggleSort: (key: string) => set({ sortBy: key, order: sortBy === key && order === 'asc' ? 'desc' : 'asc' }),
    reload: () => setVersion((v) => v + 1),
  };
}
