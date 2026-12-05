import { describe, expect, it } from 'vitest';
import { bulanBerikutnya, geserTanggal, hariIniWib, isoWib, namaBulan, rupiah } from './format';

describe('format', () => {
  it('rupiah memakai pemisah ribuan id-ID', () => {
    expect(rupiah(8000)).toBe('Rp 8.000');
    expect(rupiah(0)).toBe('Rp 0');
    expect(rupiah(1234567)).toBe('Rp 1.234.567');
  });

  it('nama bulan dan bulan berikutnya, termasuk lintas tahun', () => {
    expect(namaBulan('2026-11')).toBe('November 2026');
    expect(bulanBerikutnya('2026-11')).toBe('2026-12');
    expect(bulanBerikutnya('2026-12')).toBe('2027-01');
    expect(namaBulan(bulanBerikutnya('2026-12'))).toBe('Januari 2027');
  });

  it('isoWib menghasilkan offset +07:00 yang benar', () => {
    expect(isoWib(new Date('2026-12-04T14:05:06.000Z'))).toBe('2026-12-04T21:05:06+07:00');
    // Lewat tengah malam WIB.
    expect(isoWib(new Date('2026-12-04T17:30:00.000Z'))).toBe('2026-12-05T00:30:00+07:00');
  });

  it('hariIniWib dan geserTanggal', () => {
    expect(hariIniWib(new Date('2026-12-04T17:30:00.000Z'))).toBe('2026-12-05');
    expect(geserTanggal('2026-12-04', -1)).toBe('2026-12-03');
    expect(geserTanggal('2027-01-01', -1)).toBe('2026-12-31');
  });
});
