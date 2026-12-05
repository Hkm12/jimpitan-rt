import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';

type Props = {
  terbuka: boolean;
  onTutup: () => void;
  judul: ReactNode;
  children: ReactNode;
  kaki?: ReactNode;
  ukuran?: 'sm' | 'md' | 'lg' | 'xl';
  /** Cegah menutup lewat klik latar/Escape (mis. saat menyimpan). */
  kunci?: boolean;
};

const UKURAN = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

/** Dialog modal sederhana dengan fokus awal, Escape, dan klik latar untuk menutup. */
export function Modal({ terbuka, onTutup, judul, children, kaki, ukuran = 'md', kunci }: Props) {
  const idJudul = useId();
  const panel = useRef<HTMLDivElement>(null);
  const tutupRef = useRef(onTutup);
  useEffect(() => {
    tutupRef.current = onTutup;
  });

  useEffect(() => {
    if (!terbuka) return;
    const sebelumnya = document.activeElement as HTMLElement | null;
    const elemen = panel.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea,button[data-fokus]');
    (elemen ?? panel.current)?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      sebelumnya?.focus?.();
    };
  }, [terbuka]);

  useEffect(() => {
    if (!terbuka) return;
    const tombol = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !kunci) tutupRef.current();
    };
    document.addEventListener('keydown', tombol);
    return () => document.removeEventListener('keydown', tombol);
  }, [terbuka, kunci]);

  if (!terbuka) return null;

  return createPortal(
    <div className="animasi-latar-masuk tanpa-cetak fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => {
      if (e.target === e.currentTarget && !kunci) onTutup();
    }}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idJudul}
        tabIndex={-1}
        className={cn('animasi-panel-masuk flex max-h-[92vh] w-full flex-col rounded-t-xl bg-white shadow-xl sm:rounded-xl', UKURAN[ukuran])}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <h2 id={idJudul} className="text-base font-semibold text-slate-900">
            {judul}
          </h2>
          <button
            type="button"
            onClick={onTutup}
            disabled={kunci}
            className="-m-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94z" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {kaki && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">{kaki}</div>}
      </div>
    </div>,
    document.body,
  );
}
