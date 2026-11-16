import type { ReactNode } from 'react';
import { formatWaktu } from '@/lib/format';
import { usePengaturanNilai } from '@/features/pengaturan/api';

/** Kop laporan; tampil di layar dan saat dicetak. Nama RT diambil dari respons laporan (`rt`). */
export function KopLaporan({ rt, judul, subjudul }: { rt: string; judul: string; subjudul: ReactNode }) {
  const alamat = usePengaturanNilai('rt.alamat');
  return (
    <header className="mb-4 border-b-2 border-slate-800 pb-3 text-center">
      <p className="text-xs font-semibold tracking-wider text-slate-600 uppercase">Jimpitan {rt}</p>
      {alamat ? <p className="text-xs text-slate-500">{String(alamat)}</p> : null}
      <h2 className="mt-1 text-lg font-bold text-slate-900">{judul}</h2>
      <p className="text-sm text-slate-600">{subjudul}</p>
      <p className="hanya-cetak mt-1 text-[10px] text-slate-500">Dicetak {formatWaktu(new Date().toISOString())}</p>
    </header>
  );
}

export function RingkasanLaporan({ item }: { item: Array<[string, ReactNode]> }) {
  return (
    <dl className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 print:grid-cols-4">
      {item.map(([label, nilai]) => (
        <div key={label} className="rounded-md border border-slate-200 px-3 py-2">
          <dt className="text-xs text-slate-500">{label}</dt>
          <dd className="text-base font-semibold tabular-nums text-slate-900">{nilai}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TandaTangan() {
  return (
    <div className="hanya-cetak mt-10">
      <div className="ml-auto w-56 text-center text-sm">
        <p>Mengetahui,</p>
        <p className="mt-16 border-t border-slate-800 pt-1">Pengurus RT</p>
      </div>
    </div>
  );
}
