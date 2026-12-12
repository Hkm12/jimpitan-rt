/**
 * Keterangan tunggakan/kredit/pemutihan dari server: kalimat siap tampil yang
 * ditampilkan apa adanya sebagai baris kecil di bawah status bulan ini
 * (Zona Saya & Rekap Bulanan). Parsing defensif: field boleh absen (server
 * lama) atau berbentuk tidak sesuai — hasilnya daftar kosong, tidak crash.
 */
export function keteranganTampil(keterangan: unknown): string[] {
  if (!Array.isArray(keterangan)) return [];
  return keterangan
    .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
    .map((k) => k.trim());
}
