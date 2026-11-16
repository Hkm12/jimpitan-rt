import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { Input } from './ui/Input';

/** Kotak pencarian dengan jeda (debounce) sebelum memicu pencarian. */
export function InputCari({ nilai, onCari, placeholder = 'Cari…' }: { nilai: string; onCari: (v: string) => void; placeholder?: string }) {
  const [teks, setTeks] = useState(nilai);
  const tertunda = useDebounce(teks);

  useEffect(() => {
    if (tertunda !== nilai) onCari(tertunda);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tertunda]);

  return <Input type="search" value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={placeholder} aria-label={placeholder} />;
}
