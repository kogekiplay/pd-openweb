import { useEffect, useState } from 'react';

export default function useApi<Args, Data>(
  fetchFn: (args: Args) => PromiseLike<Data>,
  args: Args,
  fakeData?: Data,
): [loading: boolean, error: unknown, data: Data | null] {
  const key = JSON.stringify(args);
  const [result, setResult] = useState<{ key: string; loading: boolean; error: unknown; data: Data | null }>({
    key, loading: true, error: null, data: null,
  });
  useEffect(() => {
    if (fakeData) {
      return undefined;
    }

    let current = true;
    setResult({ key, loading: true, error: null, data: null });
    Promise.resolve()
      .then(() => fetchFn(args))
      .then(resData => {
        if (current) setResult({ key, loading: false, error: null, data: resData });
      })
      .catch(error => {
        if (current) setResult({ key, loading: false, error, data: null });
      });
    return () => {
      current = false;
    };
  }, [fetchFn, key, fakeData]);
  if (fakeData) return [false, null, fakeData];
  return result.key === key ? [result.loading, result.error, result.data] : [true, null, null];
}
