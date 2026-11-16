import type { ReactNode } from 'react';
import { keApiError } from '@/lib/http';
import { Alert } from './Alert';
import { Button } from './Button';

export function KeadaanGalat({ galat, onUlang }: { galat: unknown; onUlang?: () => void }) {
  const g = keApiError(galat);
  return (
    <Alert nada="galat" judul="Gagal memuat data">
      <p>{g.pesan}</p>
      {onUlang && (
        <Button varian="secondary" ukuran="sm" className="mt-2" onClick={onUlang}>
          Coba lagi
        </Button>
      )}
    </Alert>
  );
}

export function KeadaanKosong({ judul, children }: { judul: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <p className="font-medium text-slate-700">{judul}</p>
      {children && <div className="mt-2 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

/** Bar filter di atas tabel. */
export function BarFilter({ children }: { children: ReactNode }) {
  return <div className="tanpa-cetak flex flex-wrap items-end gap-3 border-b border-slate-100 px-4 py-3">{children}</div>;
}

export function ItemFilter({ label, children, lebar = 'w-full sm:w-44' }: { label: string; children: ReactNode; lebar?: string }) {
  return (
    <label className={`block text-xs font-medium text-slate-600 ${lebar}`}>
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}
