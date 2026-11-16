import type { LabelQr } from '../types';

/** Satu kartu label QR siap cetak (± 60 × 85 mm). */
export function KartuLabel({ label, gambar, rt }: { label: LabelQr; gambar: string | undefined; rt: string }) {
  return (
    <article className="kartu-label flex flex-col items-center rounded-lg border border-slate-300 bg-white px-3 py-3 text-center text-black">
      <p className="w-full truncate text-[10px] font-semibold tracking-wide text-slate-600 uppercase">Jimpitan {rt}</p>
      {gambar ? (
        <img src={gambar} alt={`QR rumah ${label.kode_rumah}`} className="my-1.5 aspect-square w-[42mm] max-w-full" />
      ) : (
        <div className="my-1.5 aspect-square w-[42mm] max-w-full animate-pulse bg-slate-100" />
      )}
      <p className="text-2xl leading-tight font-bold tracking-wide">{label.kode_rumah}</p>
      <p className="mt-0.5 line-clamp-2 text-xs leading-snug">{label.alamat}</p>
      <p className="mt-1 text-[10px] text-slate-500">
        {label.zona ? `${label.zona} · ` : ''}QR v{label.versi}
      </p>
    </article>
  );
}
