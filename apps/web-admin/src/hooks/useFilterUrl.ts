import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Menyimpan filter daftar di query string URL (bisa dibagikan/ditautkan dari dashboard).
 * Mengubah filter selain `halaman` otomatis kembali ke halaman 1.
 */
export function useFilterUrl<K extends string>(bawaan: Record<K, string>) {
  const [params, setParams] = useSearchParams();

  const kunciBawaan = JSON.stringify(bawaan);
  const nilai = useMemo(() => {
    const awal = JSON.parse(kunciBawaan) as Record<K, string>;
    const hasil = { ...awal };
    for (const k of Object.keys(awal) as K[]) {
      const v = params.get(k);
      if (v !== null) hasil[k] = v;
    }
    return hasil;
  }, [params, kunciBawaan]);

  const halaman = Math.max(1, Number.parseInt(params.get('halaman') ?? '1', 10) || 1);

  const atur = useCallback(
    (ubah: Partial<Record<K | 'halaman', string | number>>) => {
      setParams(
        (lama) => {
          const baru = new URLSearchParams(lama);
          for (const [k, v] of Object.entries(ubah)) {
            if (v === '' || v === undefined || v === null) baru.delete(k);
            else baru.set(k, String(v));
          }
          if (!('halaman' in ubah)) baru.delete('halaman');
          return baru;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return { filter: nilai, halaman, atur };
}
