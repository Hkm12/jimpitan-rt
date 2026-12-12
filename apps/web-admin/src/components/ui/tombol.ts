import { cn } from '@/lib/cn';

export type VarianTombol = 'primary' | 'secondary' | 'danger' | 'ghost' | 'warning';
export type UkuranTombol = 'sm' | 'md';

const VARIAN: Record<VarianTombol, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 disabled:bg-brand-700/60',
  secondary: 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/60',
  warning: 'bg-amber-500 text-white hover:bg-amber-600 disabled:bg-amber-500/60',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:text-slate-400',
};
const UKURAN: Record<UkuranTombol, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
};

export function kelasTombol(varian: VarianTombol = 'primary', ukuran: UkuranTombol = 'md', ekstra?: string): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap transition duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100',
    VARIAN[varian],
    UKURAN[ukuran],
    ekstra,
  );
}
