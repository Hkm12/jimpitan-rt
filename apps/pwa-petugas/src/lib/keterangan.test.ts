import { describe, expect, it } from 'vitest';
import { keteranganTampil } from './keterangan';

describe('keteranganTampil', () => {
  it('mengembalikan kalimat server apa adanya (terpangkas)', () => {
    expect(
      keteranganTampil([
        'Masih ada tunggakan November: Rp2.000.',
        '  Diputihkan bendahara.  ',
      ]),
    ).toEqual(['Masih ada tunggakan November: Rp2.000.', 'Diputihkan bendahara.']);
  });

  it('field absen (server lama) → kosong, tidak crash', () => {
    expect(keteranganTampil(undefined)).toEqual([]);
    expect(keteranganTampil(null)).toEqual([]);
    expect(keteranganTampil([])).toEqual([]);
  });

  it('bentuk rusak dilewati: bukan daftar, entri bukan string/kosong', () => {
    expect(keteranganTampil('Masih ada tunggakan November: Rp2.000.')).toEqual([]);
    expect(keteranganTampil({})).toEqual([]);
    expect(keteranganTampil(['Kelebihan Desember masuk kredit Januari.', 42, null, '   ', ''])).toEqual([
      'Kelebihan Desember masuk kredit Januari.',
    ]);
  });
});
