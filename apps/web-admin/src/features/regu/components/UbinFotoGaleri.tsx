import { formatTanggal } from '@/lib/format';
import type { FotoGaleri } from '../types';
import { useFotoSerahan } from './FotoReguModal';

/** Satu ubin foto pada Galeri Absen: gambar penyerahan + label tanggal tugas dan regu. */
export function UbinFotoGaleri({ foto, onKlik }: { foto: FotoGaleri; onKlik: () => void }) {
  const { url, isPending, error } = useFotoSerahan(foto.id);
  const penekan = foto.diserahkan_oleh?.nama;

  return (
    <button
      type="button"
      onClick={onKlik}
      className="overflow-hidden rounded-lg border border-slate-200 bg-white text-left shadow-sm transition hover:border-brand-300 hover:shadow"
    >
      <div className="aspect-[4/3] w-full bg-slate-100">
        {url ? (
          <img src={url} alt={`Foto penyerahan ${foto.regu} tanggal ${formatTanggal(foto.tanggal_tugas)}`} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center px-3 text-center text-xs text-slate-400">
            {error ? 'Foto tidak dapat dimuat' : isPending ? 'Memuat foto…' : 'Tidak ada gambar'}
          </div>
        )}
      </div>
      <div className="space-y-0.5 px-3 py-2.5">
        <p className="text-sm font-medium text-slate-800">{formatTanggal(foto.tanggal_tugas)}</p>
        <p className="truncate text-xs text-slate-500">
          {foto.regu}
          {penekan ? ` · diserahkan oleh ${penekan}` : ''}
        </p>
      </div>
    </button>
  );
}
