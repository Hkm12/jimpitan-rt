import { useEffect, useState } from 'react';

export function useDebounce<T>(nilai: T, jeda = 350): T {
  const [hasil, setHasil] = useState(nilai);
  useEffect(() => {
    const t = setTimeout(() => setHasil(nilai), jeda);
    return () => clearTimeout(t);
  }, [nilai, jeda]);
  return hasil;
}
