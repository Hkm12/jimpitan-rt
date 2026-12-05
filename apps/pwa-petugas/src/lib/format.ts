/** Format tampilan (Bahasa Indonesia), setara `Format` di aplikasi Android. */

const formatAngka = new Intl.NumberFormat('id-ID');

/** `Rp 8.000` */
export function rupiah(nilai: number): string {
  return `Rp ${formatAngka.format(Math.round(nilai))}`;
}

export const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** Kunci bulan `2026-11` → `November 2026`. */
export function namaBulan(kunciBulan: string): string {
  const [tahun, bulan] = kunciBulan.split('-').map(Number);
  if (!tahun || !bulan || bulan < 1 || bulan > 12) return kunciBulan;
  return `${NAMA_BULAN[bulan - 1]} ${tahun}`;
}

/** Kunci bulan berikutnya: `2026-11` → `2026-12`; `2026-12` → `2027-01`. */
export function bulanBerikutnya(kunciBulan: string): string {
  const [tahun, bulan] = kunciBulan.split('-').map(Number);
  const dt = new Date(Date.UTC(tahun, bulan, 1)); // bulan (1-based) = indeks bulan berikutnya
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

const formatTanggal = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const formatTanggalSingkat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const formatJam = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Jakarta',
});

/** `Jumat, 4 Desember 2026` dari `2026-12-04` atau timestamp ISO. */
export function labelTanggal(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = new Date(nilai.length === 10 ? `${nilai}T00:00:00+07:00` : nilai);
  return Number.isNaN(d.getTime()) ? nilai : formatTanggal.format(d);
}

/** `4 Des 2026`. */
export function labelTanggalSingkat(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = new Date(nilai.length === 10 ? `${nilai}T00:00:00+07:00` : nilai);
  return Number.isNaN(d.getTime()) ? nilai : formatTanggalSingkat.format(d);
}

/** `21.05` dari timestamp ISO (zona WIB). */
export function labelJam(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = new Date(nilai);
  return Number.isNaN(d.getTime()) ? '-' : formatJam.format(d).replace(':', '.');
}

/**
 * ISO 8601 dalam WIB (`+07:00`), sama seperti `isoWib()` di aplikasi Android —
 * format `dicatat_at_perangkat` yang dikirim ke server.
 */
export function isoWib(waktu: Date): string {
  const wib = new Date(waktu.getTime() + 7 * 60 * 60 * 1000);
  const dua = (n: number) => String(n).padStart(2, '0');
  return (
    `${wib.getUTCFullYear()}-${dua(wib.getUTCMonth() + 1)}-${dua(wib.getUTCDate())}` +
    `T${dua(wib.getUTCHours())}:${dua(wib.getUTCMinutes())}:${dua(wib.getUTCSeconds())}+07:00`
  );
}

/** Tanggal hari ini (WIB) dalam format `YYYY-MM-DD`. */
export function hariIniWib(sekarang: Date = new Date()): string {
  return isoWib(sekarang).slice(0, 10);
}

/**
 * Label waktu relatif terhadap `sekarang` — setara `Format.relatif` Android:
 * `baru saja`, `5 menit lalu`, `2 jam lalu`, `kemarin`, atau tanggal singkat.
 */
export function labelRelatif(nilai: string | null | undefined, sekarang: Date = new Date()): string {
  if (!nilai) return '-';
  const d = new Date(nilai);
  if (Number.isNaN(d.getTime())) return '-';
  const selisihMs = sekarang.getTime() - d.getTime();
  if (selisihMs < 60_000) return 'baru saja';
  const menit = Math.floor(selisihMs / 60_000);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari === 1) return 'kemarin';
  if (hari < 7) return `${hari} hari lalu`;
  return labelTanggalSingkat(nilai);
}

/** Geser tanggal `YYYY-MM-DD` sejumlah hari (murni tanggal, tanpa zona). */
export function geserTanggal(tanggal: string, hari: number): string {
  const [y, m, d] = tanggal.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + hari));
  const dua = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${dua(dt.getUTCMonth() + 1)}-${dua(dt.getUTCDate())}`;
}
