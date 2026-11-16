/**
 * Utilitas format tampilan: rupiah & tanggal/waktu WIB (A-01, A-02).
 * Uang selalu integer rupiah. Waktu dari server berformat ISO 8601 dengan offset.
 */

export const ZONA_WAKTU = 'Asia/Jakarta';
/** WIB tidak mengenal DST, sehingga offset selalu +07:00. */
const OFFSET_WIB = '+07:00';

const pemisahRibuan = (n: number): string =>
  Math.trunc(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** 2000 → "Rp 2.000"; -1500 → "-Rp 1.500"; null → "-". */
export function formatRupiah(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return '-';
  const tanda = nilai < 0 ? '-' : '';
  return `${tanda}Rp ${pemisahRibuan(nilai)}`;
}

/** Angka biasa dengan pemisah ribuan: 12500 → "12.500". */
export function formatAngka(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return '-';
  return `${nilai < 0 ? '-' : ''}${pemisahRibuan(nilai)}`;
}

/** Selisih dengan tanda: 500 → "+Rp 500", -500 → "-Rp 500", 0 → "Rp 0". */
export function formatSelisih(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined) return '-';
  return nilai > 0 ? `+${formatRupiah(nilai)}` : formatRupiah(nilai);
}

/** "Rp 2.000" / "2.000" / "2000" → 2000. Mengembalikan null bila kosong/tidak valid. */
export function parseRupiah(teks: string): number | null {
  const bersih = teks.replace(/[^\d-]/g, '');
  if (bersih === '' || bersih === '-') return null;
  const n = Number.parseInt(bersih, 10);
  return Number.isNaN(n) ? null : n;
}

const fmtTanggal = new Intl.DateTimeFormat('id-ID', {
  timeZone: ZONA_WAKTU,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const fmtTanggalPanjang = new Intl.DateTimeFormat('id-ID', {
  timeZone: ZONA_WAKTU,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const fmtHariPendek = new Intl.DateTimeFormat('id-ID', {
  timeZone: ZONA_WAKTU,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const fmtJam = new Intl.DateTimeFormat('id-ID', {
  timeZone: ZONA_WAKTU,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const fmtJamDetik = new Intl.DateTimeFormat('id-ID', {
  timeZone: ZONA_WAKTU,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});
const fmtBagian = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_WAKTU,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Tanggal "YYYY-MM-DD" ditafsirkan sebagai tanggal WIB (tengah hari agar aman dari geseran zona). */
function keDate(nilai: string): Date | null {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(nilai) ? new Date(`${nilai}T12:00:00${OFFSET_WIB}`) : new Date(nilai);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2026-11-16" atau ISO → "16 Nov 2026". */
export function formatTanggal(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = keDate(nilai);
  return d ? fmtTanggal.format(d) : '-';
}

/** "2026-11-16" → "Senin, 16 November 2026". */
export function formatTanggalPanjang(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = keDate(nilai);
  return d ? fmtTanggalPanjang.format(d) : '-';
}

/** "2026-11-16" → "Sen, 16 Nov". */
export function formatHariPendek(nilai: string): string {
  const d = keDate(nilai);
  return d ? fmtHariPendek.format(d) : nilai;
}

/** ISO → "19.30" (jam WIB). */
export function formatJam(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = keDate(nilai);
  return d ? fmtJam.format(d).replace(':', '.') : '-';
}

/** ISO / Date / epoch ms → "19:30:05" (jam WIB dengan detik), untuk indikator pembaruan. */
export function formatJamDetik(nilai: string | number | Date | null | undefined): string {
  if (nilai === null || nilai === undefined || nilai === '' || nilai === 0) return '-';
  const d = nilai instanceof Date ? nilai : new Date(nilai);
  return Number.isNaN(d.getTime()) ? '-' : fmtJamDetik.format(d).replace(/\./g, ':');
}

/** ISO → "16 Nov 2026 19.30 WIB". */
export function formatWaktu(nilai: string | null | undefined): string {
  if (!nilai) return '-';
  const d = keDate(nilai);
  if (!d) return '-';
  return `${fmtTanggal.format(d)} ${fmtJam.format(d).replace(':', '.')} WIB`;
}

function bagianWib(d: Date): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const p of fmtBagian.formatToParts(d)) hasil[p.type] = p.value;
  if (hasil.hour === '24') hasil.hour = '00';
  return hasil;
}

/** Tanggal hari ini menurut WIB: "YYYY-MM-DD". */
export function hariIniWib(sekarang: Date = new Date()): string {
  const b = bagianWib(sekarang);
  return `${b.year}-${b.month}-${b.day}`;
}

/** ISO → nilai untuk <input type="datetime-local"> dalam WIB: "2026-11-16T19:30". */
export function isoKeInputWib(nilai: string | null | undefined): string {
  if (!nilai) return '';
  const d = new Date(nilai);
  if (Number.isNaN(d.getTime())) return '';
  const b = bagianWib(d);
  return `${b.year}-${b.month}-${b.day}T${b.hour}:${b.minute}`;
}

/** Nilai input "2026-11-16T19:30" (dianggap WIB) → "2026-11-16T19:30:00+07:00". */
export function inputWibKeIso(nilai: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(nilai.trim());
  if (!m) return null;
  return `${m[1]}T${m[2]}:${m[3] ?? '00'}${OFFSET_WIB}`;
}

/** Menggeser tanggal "YYYY-MM-DD" sebanyak n hari. */
export function tambahHari(tanggal: string, n: number): string {
  const [y, mo, d] = tanggal.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Daftar tanggal inklusif dari..sampai (format YYYY-MM-DD). */
export function rentangTanggal(dari: string, sampai: string): string[] {
  const hasil: string[] = [];
  for (let t = dari; t <= sampai && hasil.length < 62; t = tambahHari(t, 1)) hasil.push(t);
  return hasil;
}

/** Tanggal awal bulan berjalan WIB. */
export function awalBulanWib(sekarang: Date = new Date()): string {
  return `${hariIniWib(sekarang).slice(0, 8)}01`;
}

/** Ubah snake_case menjadi label: "tidak_ada_penghuni" → "Tidak ada penghuni". */
export function labelDariKode(kode: string | null | undefined): string {
  if (!kode) return '-';
  const t = kode.replace(/[_.]/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
