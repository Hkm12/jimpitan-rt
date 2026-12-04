import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useCountUp } from '@/hooks/useCountUp';
import { formatAngka } from '@/lib/format';

export function Card({ children, className, judul, aksi }: { children: ReactNode; className?: string; judul?: ReactNode; aksi?: ReactNode }) {
  return (
    <section className={cn('rounded-lg border border-slate-200 bg-white shadow-xs', className)}>
      {(judul || aksi) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          {judul && <h2 className="text-sm font-semibold text-slate-800">{judul}</h2>}
          {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function KartuStatistik({
  label,
  nilai,
  keterangan,
  nada = 'netral',
  angka,
  formatNilai = formatAngka,
}: {
  label: string;
  nilai: ReactNode;
  keterangan?: ReactNode;
  nada?: 'netral' | 'positif' | 'negatif';
  /** Bila diisi, nilai tampil sebagai count-up dari angka ini (formatNilai memformatnya). */
  angka?: number;
  formatNilai?: (n: number) => string;
}) {
  const teranimasi = useCountUp(angka ?? 0);
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      <p
        className={cn(
          'mt-1 text-2xl font-semibold tabular-nums',
          nada === 'positif' && 'text-emerald-700',
          nada === 'negatif' && 'text-red-700',
          nada === 'netral' && 'text-slate-900',
        )}
      >
        {angka !== undefined ? formatNilai(teranimasi) : nilai}
      </p>
      {keterangan && <p className="mt-1 text-xs text-slate-500">{keterangan}</p>}
    </div>
  );
}

/** Daftar pasangan label–nilai (detail). */
export function DaftarInfo({ item, className }: { item: Array<[string, ReactNode]>; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2', className)}>
      {item.map(([label, nilai]) => (
        <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-1.5 sm:block sm:border-0 sm:py-0">
          <dt className="text-slate-500">{label}</dt>
          <dd className="text-right font-medium text-slate-800 sm:text-left">{nilai ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
}
