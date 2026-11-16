import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type NadaBadge = 'abu' | 'hijau' | 'kuning' | 'merah' | 'biru' | 'teal' | 'ungu' | 'oranye';

const NADA: Record<NadaBadge, string> = {
  abu: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  hijau: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  kuning: 'bg-amber-50 text-amber-800 ring-amber-600/30',
  merah: 'bg-red-50 text-red-700 ring-red-600/20',
  biru: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  teal: 'bg-brand-50 text-brand-800 ring-brand-600/20',
  ungu: 'bg-violet-50 text-violet-800 ring-violet-600/20',
  oranye: 'bg-orange-50 text-orange-800 ring-orange-600/20',
};

export function Badge({ nada = 'abu', children, className }: { nada?: NadaBadge; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        NADA[nada],
        className,
      )}
    >
      {children}
    </span>
  );
}
