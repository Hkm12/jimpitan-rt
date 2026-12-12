import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Memuat } from './Spinner';

export type Kolom<T> = {
  kunci: string;
  judul: ReactNode;
  isi: (baris: T, indeks: number) => ReactNode;
  /** Kelas untuk <th> dan <td>, mis. "angka" untuk kolom uang. */
  className?: string;
  /** Sembunyikan di layar kecil. */
  sembunyiMobile?: boolean;
};

type Props<T> = {
  kolom: Array<Kolom<T>>;
  data: T[] | undefined;
  kunciBaris: (baris: T) => string;
  memuat?: boolean;
  kosong?: ReactNode;
  kelasBaris?: (baris: T) => string | undefined;
  kaki?: ReactNode;
  className?: string;
  padat?: boolean;
};

/** Tabel data responsif (gulir horizontal di layar kecil). */
export function DataTable<T>({ kolom, data, kunciBaris, memuat, kosong, kelasBaris, kaki, className, padat }: Props<T>) {
  const sel = padat ? 'px-3 py-1.5' : 'px-3 py-2.5';
  return (
    <div className={cn('area-cetak relative overflow-x-auto', className)}>
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            {kolom.map((k) => (
              <th
                key={k.kunci}
                scope="col"
                className={cn(
                  'px-3 py-2 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-slate-600 uppercase',
                  k.className,
                  k.sembunyiMobile && 'hidden md:table-cell',
                )}
              >
                {k.judul}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {memuat && !data ? (
            <tr>
              <td colSpan={kolom.length}>
                <Memuat />
              </td>
            </tr>
          ) : !data || data.length === 0 ? (
            <tr>
              <td colSpan={kolom.length} className="px-3 py-10 text-center text-sm text-slate-500">
                {kosong ?? 'Tidak ada data.'}
              </td>
            </tr>
          ) : (
            data.map((baris, i) => (
              <tr key={kunciBaris(baris)} className={cn('align-top transition-colors hover:bg-slate-50/70', kelasBaris?.(baris))}>
                {kolom.map((k) => (
                  <td key={k.kunci} className={cn(sel, 'text-slate-700', k.className, k.sembunyiMobile && 'hidden md:table-cell')}>
                    {k.isi(baris, i)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        {kaki && <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">{kaki}</tfoot>}
      </table>
    </div>
  );
}
