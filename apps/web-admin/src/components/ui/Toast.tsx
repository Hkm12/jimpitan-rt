import { useCallback, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { KonteksToast, type NadaToast } from './toast-context';

type Item = { id: number; pesan: string; nada: NadaToast };

let urutan = 0;

export function PenyediaToast({ children }: { children: ReactNode }) {
  const [daftar, setDaftar] = useState<Item[]>([]);

  const tampilkan = useCallback((pesan: string, nada: NadaToast = 'sukses') => {
    const id = ++urutan;
    setDaftar((d) => [...d.slice(-3), { id, pesan, nada }]);
    setTimeout(() => setDaftar((d) => d.filter((t) => t.id !== id)), nada === 'galat' ? 7000 : 4000);
  }, []);

  return (
    <KonteksToast.Provider value={tampilkan}>
      {children}
      <div className="tanpa-cetak pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6" aria-live="polite">
        {daftar.map((t) => (
          <div
            key={t.id}
            className={cn(
              'animasi-toast-masuk pointer-events-auto w-full max-w-sm rounded-md px-4 py-3 text-sm text-white shadow-lg',
              t.nada === 'sukses' && 'bg-emerald-700',
              t.nada === 'galat' && 'bg-red-700',
              t.nada === 'info' && 'bg-slate-800',
            )}
            role={t.nada === 'galat' ? 'alert' : 'status'}
          >
            {t.pesan}
          </div>
        ))}
      </div>
    </KonteksToast.Provider>
  );
}
