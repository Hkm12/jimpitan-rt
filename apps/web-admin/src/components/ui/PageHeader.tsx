import type { ReactNode } from 'react';

export function PageHeader({ judul, deskripsi, aksi, kembali }: { judul: ReactNode; deskripsi?: ReactNode; aksi?: ReactNode; kembali?: ReactNode }) {
  return (
    <div className="tanpa-cetak mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kembali && <div className="mb-1 text-sm">{kembali}</div>}
        <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{judul}</h1>
        {deskripsi && <p className="mt-1 text-sm text-slate-500">{deskripsi}</p>}
      </div>
      {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
    </div>
  );
}
