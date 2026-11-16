import type { MetaPaginasi } from '@/types/api';
import { formatAngka } from '@/lib/format';
import { Button } from './Button';

export function Pagination({ meta, onHalaman }: { meta: MetaPaginasi | undefined; onHalaman: (halaman: number) => void }) {
  if (!meta || meta.total === 0) return null;
  const awal = (meta.halaman - 1) * meta.per_halaman + 1;
  const akhir = Math.min(meta.halaman * meta.per_halaman, meta.total);
  return (
    <nav className="tanpa-cetak flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm text-slate-600" aria-label="Paginasi">
      <p>
        Menampilkan <span className="font-medium">{formatAngka(awal)}</span>–<span className="font-medium">{formatAngka(akhir)}</span> dari{' '}
        <span className="font-medium">{formatAngka(meta.total)}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button varian="secondary" ukuran="sm" disabled={meta.halaman <= 1} onClick={() => onHalaman(meta.halaman - 1)}>
          ‹ Sebelumnya
        </Button>
        <span className="tabular-nums">
          {meta.halaman} / {Math.max(meta.total_halaman, 1)}
        </span>
        <Button varian="secondary" ukuran="sm" disabled={meta.halaman >= meta.total_halaman} onClick={() => onHalaman(meta.halaman + 1)}>
          Berikutnya ›
        </Button>
      </div>
    </nav>
  );
}
