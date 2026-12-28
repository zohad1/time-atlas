import { useEffect, useState } from 'react';

export type Resource<T> =
  | { status: 'loading'; data?: undefined }
  | { status: 'ready'; data: T }
  | { status: 'failed'; data?: undefined };

const cache = new Map<string, Promise<unknown>>();

/** Fetches JSON once per URL. Failures are forgotten, so the next attempt tries again. */
export function fetchJson<T>(url: string): Promise<T> {
  const cached = cache.get(url);
  if (cached) return cached as Promise<T>;
  const pending = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      return response.json();
    })
    .catch((error: unknown) => {
      cache.delete(url);
      throw error;
    });
  cache.set(url, pending);
  return pending as Promise<T>;
}

/** Loads a URL and ignores the answer if the URL changed in the meantime. Null loads nothing. */
export function useResource<T>(url: string | null): Resource<T> {
  const [result, setResult] = useState<{ url: string; resource: Resource<T> } | null>(null);

  useEffect(() => {
    if (!url) return;
    let isCurrent = true;
    fetchJson<T>(url).then(
      (data) => isCurrent && setResult({ url, resource: { status: 'ready', data } }),
      () => isCurrent && setResult({ url, resource: { status: 'failed' } }),
    );
    return () => {
      isCurrent = false;
    };
  }, [url]);

  return result && result.url === url ? result.resource : { status: 'loading' };
}
