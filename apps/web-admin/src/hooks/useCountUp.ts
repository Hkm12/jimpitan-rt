import { useEffect, useRef, useState } from 'react';

/** Apakah pengguna meminta gerak dikurangi (pengaturan sistem/browser)? */
export function gerakDikurangi(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Animasi angka menuju nilai target: dari 0 saat pertama tampil, lalu dari
 * nilai terakhir setiap kali target berubah (mis. data polling baru).
 * Menghormati prefers-reduced-motion — nilai langsung ditampilkan final.
 */
export function useCountUp(target: number, durasi = 700): number {
  const [tampil, setTampil] = useState(0);
  const terakhir = useRef(0);

  useEffect(() => {
    const dari = terakhir.current;
    if (dari === target || durasi <= 0 || gerakDikurangi()) {
      terakhir.current = target;
      setTampil(target);
      return;
    }
    let raf = 0;
    const mulai = performance.now();
    const langkah = (sekarang: number) => {
      const t = Math.min((sekarang - mulai) / durasi, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const nilai = dari + (target - dari) * eased;
      terakhir.current = nilai;
      setTampil(nilai);
      if (t < 1) raf = requestAnimationFrame(langkah);
    };
    raf = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(raf);
  }, [target, durasi]);

  return tampil;
}
