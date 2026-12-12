import { useEffect, useState, type ReactNode } from 'react';

/** Tombol besar ramah lapangan (target sentuh minimal 52px). */
export function Tombol({
  children,
  onClick,
  varian = 'utama',
  disabled,
  type,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  varian?: 'utama' | 'biasa' | 'bahaya' | 'hantu';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  const gaya = {
    utama: 'bg-brand-600 text-white font-semibold shadow-sm active:bg-brand-700',
    biasa: 'bg-white text-slate-800 font-semibold border border-slate-300 active:bg-slate-100',
    bahaya: 'bg-red-600 text-white font-semibold active:bg-red-700',
    hantu: 'bg-transparent text-brand-700 font-semibold active:bg-brand-50',
  }[varian];
  return (
    <button
      type={type ?? 'button'}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${gaya} ${className}`}
    >
      {children}
    </button>
  );
}

export function Kartu({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>
      {children}
    </div>
  );
}

export function PesanGalat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-800 ring-1 ring-red-200">
      {pesan}
    </div>
  );
}

export function Lencana({
  children,
  warna = 'slate',
}: {
  children: ReactNode;
  warna?: 'slate' | 'teal' | 'hijau' | 'kuning' | 'merah' | 'biru';
}) {
  const gaya = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-300',
    teal: 'bg-brand-50 text-brand-800 ring-brand-200',
    hijau: 'bg-green-100 text-green-800 ring-green-300',
    kuning: 'bg-amber-100 text-amber-900 ring-amber-300',
    merah: 'bg-red-100 text-red-800 ring-red-300',
    biru: 'bg-sky-100 text-sky-800 ring-sky-300',
  }[warna];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${gaya}`}
    >
      {children}
    </span>
  );
}

export function Kolom({
  label,
  galat,
  children,
  wajib,
}: {
  label: string;
  galat?: string | null;
  children: ReactNode;
  wajib?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
        {wajib ? <span className="text-red-600"> *</span> : null}
      </span>
      {children}
      {galat ? <span className="mt-1 block text-sm text-red-700">{galat}</span> : null}
    </label>
  );
}

export const gayaInput =
  'w-full min-h-[52px] rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none';

/** Dialog konfirmasi sederhana (untuk "Catat untuk Bulan Depan" dll.). */
export function DialogKonfirmasi({
  judul,
  isi,
  ya = 'Ya',
  batal = 'Batal',
  onYa,
  onBatal,
}: {
  judul: string;
  isi: string;
  ya?: string;
  batal?: string;
  onYa: () => void;
  onBatal: () => void;
}) {
  useEffect(() => {
    const tangani = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBatal();
    };
    window.addEventListener('keydown', tangani);
    return () => window.removeEventListener('keydown', tangani);
  }, [onBatal]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={judul}
      onClick={onBatal}
    >
      <div
        className="dialog-masuk w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-slate-900">{judul}</h2>
        <p className="mt-2 whitespace-pre-line text-base text-slate-700">{isi}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Tombol varian="biasa" onClick={onBatal}>
            {batal}
          </Tombol>
          <Tombol onClick={onYa}>{ya}</Tombol>
        </div>
      </div>
    </div>
  );
}

/** Pemberitahuan singkat di bagian bawah layar. */
export function useToast(): {
  toast: string | null;
  tampilkan: (pesan: string) => void;
} {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  return { toast, tampilkan: setToast };
}

export function Toast({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
      <div className="rounded-full bg-slate-900 px-5 py-3 text-center text-sm font-medium text-white shadow-lg">
        {pesan}
      </div>
    </div>
  );
}
