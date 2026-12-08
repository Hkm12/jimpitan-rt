import { describe, expect, it } from 'vitest';
import { saringRumahZona } from './zona';
import type { RumahZonaSayaData } from './types';

function rumahZona(ubah: Partial<RumahZonaSayaData['rumah']> = {}, posisi: Partial<RumahZonaSayaData> = {}): RumahZonaSayaData {
  return {
    rumah: {
      id: 'r1',
      kode_rumah: 'A-01',
      alamat: 'Jl. Mawar 1',
      nomor_rumah: null,
      nama_kepala_keluarga: 'Pak Ahmad',
      ...ubah,
    },
    target: 8000,
    saldo_awal: 0,
    terbayar_bulan_ini: 4000,
    total: 4000,
    kurang: 4000,
    lunas: false,
    status: 'belum_lunas',
    saldo_bulan_depan: 0,
    ...posisi,
  };
}

const daftar = [
  rumahZona(),
  rumahZona({ id: 'r2', kode_rumah: 'A-02', alamat: null, nama_kepala_keluarga: 'Bu Sri' }, { lunas: true, kurang: 0 }),
];

describe('saringRumahZona', () => {
  it('tanpa kata kunci mengembalikan semua', () => {
    expect(saringRumahZona(daftar, '')).toHaveLength(2);
    expect(saringRumahZona(daftar, '   ')).toHaveLength(2);
  });

  it('cocok pada kode, nama KK, dan alamat (tidak peka huruf)', () => {
    expect(saringRumahZona(daftar, 'ahmad').map((r) => r.rumah.kode_rumah)).toEqual(['A-01']);
    expect(saringRumahZona(daftar, 'A-02').map((r) => r.rumah.kode_rumah)).toEqual(['A-02']);
    expect(saringRumahZona(daftar, 'MAWAR').map((r) => r.rumah.kode_rumah)).toEqual(['A-01']);
    expect(saringRumahZona(daftar, 'zzz')).toHaveLength(0);
  });
});
