import { cn } from '@/lib/cn';

export type ItemTab<K extends string> = { kunci: K; label: string; jumlah?: number };

export function Tabs<K extends string>({ item, aktif, onPilih }: { item: Array<ItemTab<K>>; aktif: K; onPilih: (k: K) => void }) {
  return (
    <div className="tanpa-cetak mb-4 overflow-x-auto border-b border-slate-200" role="tablist">
      <div className="flex gap-1">
        {item.map((t) => (
          <button
            key={t.kunci}
            type="button"
            role="tab"
            aria-selected={t.kunci === aktif}
            onClick={() => onPilih(t.kunci)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
              t.kunci === aktif ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700',
            )}
          >
            {t.label}
            {t.jumlah !== undefined && (
              <span className={cn('ml-1.5 rounded-full px-1.5 text-xs', t.kunci === aktif ? 'bg-brand-100' : 'bg-slate-100')}>{t.jumlah}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
