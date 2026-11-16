/** Penanda pesan "sesi berakhir" yang ditampilkan sekali di halaman login. */
const KUNCI = 'jrt.sesi_berakhir';

export function tandaiSesiBerakhir(): void {
  try {
    sessionStorage.setItem(KUNCI, '1');
  } catch {
    // abaikan (mode privat)
  }
}

export function ambilDanHapusTandaSesi(): boolean {
  try {
    const ada = sessionStorage.getItem(KUNCI) === '1';
    sessionStorage.removeItem(KUNCI);
    return ada;
  } catch {
    return false;
  }
}

/** Tujuan setelah login hanya boleh path internal (cegah open redirect). */
export function tujuanAman(ke: string | null): string {
  return ke && ke.startsWith('/') && !ke.startsWith('//') ? ke : '/';
}
