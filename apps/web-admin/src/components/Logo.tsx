import { cn } from '@/lib/cn';

export function Logo({ besar }: { besar?: boolean }) {
  return (
    <span className={cn('inline-flex items-center justify-center rounded-lg bg-brand-700 text-white', besar ? 'h-12 w-12' : 'h-8 w-8')}>
      <svg viewBox="0 0 24 24" className={besar ? 'h-7 w-7' : 'h-5 w-5'} fill="currentColor" aria-hidden="true">
        <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
      </svg>
    </span>
  );
}
