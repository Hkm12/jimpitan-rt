import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const DASAR =
  'block w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 shadow-xs placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 aria-[invalid=true]:border-red-500';

export function Input({ className, ...rest }: ComponentProps<'input'>) {
  return <input className={cn(DASAR, 'h-10', rest.type === 'file' && 'h-auto py-1.5', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  return (
    <select className={cn(DASAR, 'h-10 pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className, rows = 3, ...rest }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={cn(DASAR, 'py-2', className)} {...rest} />;
}

export function Checkbox({ className, label, ...rest }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-sm text-slate-700', className)}>
      <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-700 accent-brand-700" {...rest} />
      {label}
    </label>
  );
}
