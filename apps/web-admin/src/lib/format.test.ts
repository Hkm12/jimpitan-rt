import { describe, expect, it } from 'vitest';
import {
  awalBulanWib,
  formatAngka,
  formatJam,
  formatJamDetik,
  formatRupiah,
  formatSelisih,
  formatTanggal,
  formatWaktu,
  hariIniWib,
  inputWibKeIso,
  isoKeInputWib,
  labelDariKode,
  parseRupiah,
  rentangTanggal,
  tambahHari,
} from './format';

describe('formatRupiah', () => {
  it('memformat integer rupiah dengan titik ribuan', () => {
    expect(formatRupiah(2000)).toBe('Rp 2.000');
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(999)).toBe('Rp 999');
    expect(formatRupiah(1234567)).toBe('Rp 1.234.567');
  });
  it('menangani negatif dan kosong', () => {
    expect(formatRupiah(-1500)).toBe('-Rp 1.500');
    expect(formatRupiah(null)).toBe('-');
    expect(formatRupiah(undefined)).toBe('-');
  });
  it('formatSelisih memberi tanda', () => {
    expect(formatSelisih(500)).toBe('+Rp 500');
    expect(formatSelisih(-500)).toBe('-Rp 500');
    expect(formatSelisih(0)).toBe('Rp 0');
  });
  it('formatAngka & parseRupiah', () => {
    expect(formatAngka(12500)).toBe('12.500');
    expect(parseRupiah('Rp 12.500')).toBe(12500);
    expect(parseRupiah('')).toBeNull();
  });
});

describe('tanggal & waktu WIB', () => {
  it('memformat tanggal YYYY-MM-DD tanpa geser zona', () => {
    expect(formatTanggal('2026-11-16')).toBe('16 Nov 2026');
    expect(formatTanggal(null)).toBe('-');
  });
  it('mengonversi waktu UTC ke WIB', () => {
    // 12:30 UTC = 19:30 WIB
    expect(formatWaktu('2026-11-16T12:30:00Z')).toBe('16 Nov 2026 19.30 WIB');
    expect(formatJam('2026-11-16T19:30:00+07:00')).toBe('19.30');
    // Lewat tengah malam UTC → tanggal WIB berikutnya
    expect(formatWaktu('2026-11-16T18:15:00Z')).toBe('17 Nov 2026 01.15 WIB');
  });
  it('hariIniWib memakai tanggal Jakarta', () => {
    expect(hariIniWib(new Date('2026-11-16T17:30:00Z'))).toBe('2026-11-17');
    expect(hariIniWib(new Date('2026-11-16T16:59:00Z'))).toBe('2026-11-16');
    expect(awalBulanWib(new Date('2026-11-30T18:00:00Z'))).toBe('2026-12-01');
  });
  it('konversi input datetime-local WIB bolak-balik', () => {
    expect(isoKeInputWib('2026-11-16T12:30:00Z')).toBe('2026-11-16T19:30');
    expect(isoKeInputWib(null)).toBe('');
    expect(inputWibKeIso('2026-11-16T19:30')).toBe('2026-11-16T19:30:00+07:00');
    expect(inputWibKeIso('salah')).toBeNull();
  });
  it('aritmetika tanggal', () => {
    expect(tambahHari('2026-11-30', 1)).toBe('2026-12-01');
    expect(rentangTanggal('2026-11-16', '2026-11-22')).toHaveLength(7);
  });
  it('labelDariKode', () => {
    expect(labelDariKode('tidak_ada_penghuni')).toBe('Tidak ada penghuni');
  });
});

describe('formatJamDetik', () => {
  it('menampilkan jam WIB dengan detik untuk indikator pembaruan', () => {
    expect(formatJamDetik('2026-11-21T12:30:05Z')).toBe('19:30:05');
    expect(formatJamDetik(Date.parse('2026-11-21T00:00:09Z'))).toBe('07:00:09');
    expect(formatJamDetik(0)).toBe('-');
  });
});
