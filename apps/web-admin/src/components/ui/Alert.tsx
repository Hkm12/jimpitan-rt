import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Nada = 'info' | 'sukses' | 'peringatan' | 'galat';

const NADA: Record<Nada, string> = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  sukses: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  peringatan: 'border-amber-200 bg-amber-50 text-amber-900',
  galat: 'border-red-200 bg-red-50 text-red-900',
};

export function Alert({ nada = 'info', judul, children, className }: { nada?: Nada; judul?: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-md border px-4 py-3 text-sm', NADA[nada], className)} role={nada === 'galat' ? 'alert' : 'status'}>
      {judul && <p className="font-semibold">{judul}</p>}
      {children && <div className={cn(judul && 'mt-1')}>{children}</div>}
    </div>
  );
}
