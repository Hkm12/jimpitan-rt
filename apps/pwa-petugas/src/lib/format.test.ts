import { describe, expect, it } from 'vitest';
import {
  bulanBerikutnya,
  geserTanggal,
  hariIniWib,
  isoWib,
  labelRelatif,
  namaBulan,
  rupiah,
} from './format';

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

  it('labelRelatif untuk indikator & status sinkron', () => {
    const sekarang = new Date('2026-12-04T14:00:00.000Z');
    expect(labelRelatif(null, sekarang)).toBe('-');
    expect(labelRelatif('2026-12-04T13:59:30.000Z', sekarang)).toBe('baru saja');
    expect(labelRelatif('2026-12-04T13:45:00.000Z', sekarang)).toBe('15 menit lalu');
    expect(labelRelatif('2026-12-04T11:00:00.000Z', sekarang)).toBe('3 jam lalu');
    expect(labelRelatif('2026-12-03T13:00:00.000Z', sekarang)).toBe('kemarin');
    expect(labelRelatif('2026-12-01T13:00:00.000Z', sekarang)).toBe('3 hari lalu');
    expect(labelRelatif('2026-11-20T13:00:00.000Z', sekarang)).toBe('20 Nov 2026');
  });
});
