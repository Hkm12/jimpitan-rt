import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';

/** Kerangka halaman login / ganti password (tanpa sidebar). */
export function KerangkaAuth({ judul, subjudul, children }: { judul: string; subjudul?: ReactNode; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-slate-50 to-slate-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Logo besar />
          <h1 className="text-xl font-semibold text-slate-900">{judul}</h1>
          {subjudul && <p className="text-sm text-slate-500">{subjudul}</p>}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
        <p className="mt-6 text-center text-xs text-slate-400">NEXTARA · Karang Taruna Kendal Sari · RT 01 / RW 03</p>
      </div>
    </main>
  );
}
