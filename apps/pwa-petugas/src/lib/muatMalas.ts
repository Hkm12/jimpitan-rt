/**
 * Muat modul dinamis dengan percobaan ulang. Kegagalan memuat chunk sesaat
 * (jaringan lapangan tidak stabil, atau cache service worker lama) tidak
 * boleh langsung menggagalkan layar — coba sekali lagi setelah jeda singkat.
 * Bila percobaan kedua pun gagal, galat diteruskan agar error boundary yang
 * menanganinya (menampilkan cadangan, bukan layar kosong).
 */
export async function muatDenganCobaLagi<T>(
  muat: () => Promise<T>,
  jedaMs = 700,
): Promise<T> {
  try {
    return await muat();
  } catch {
    await new Promise((r) => setTimeout(r, jedaMs));
    return muat();
  }
}
