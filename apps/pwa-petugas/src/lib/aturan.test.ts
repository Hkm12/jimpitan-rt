import { describe, expect, it } from 'vitest';
import {
  catatanWajib,
  isiKonfirmasiBulanDepan,
  labelTombolSimpan,
  pecahanProgres,
  perluKonfirmasiBulanDepan,
  periksaPencatatan,
  pilihanStatus,
  sarankanStatus,
  teksProgres,
} from './aturan';
import type { LunasPull } from './types';

const lunas: LunasPull = {
  rumah_id: 'r1',
  bulan: '2026-11',
  target: 8000,
  saldo_awal: 0,
  terbayar_bulan_ini: 8000,
  total: 8000,
  lunas: true,
  terverifikasi: false,
  saldo_bulan_depan: 0,
};

describe('periksaPencatatan', () => {
  it('terkumpul sah bila diterima >= tagihan', () => {
    expect(
      periksaPencatatan({ status: 'terkumpul', tagihan: 2000, diterima: 2000, metode: 'scan_qr' }),
    ).toEqual({});
    expect(
      periksaPencatatan({ status: 'terkumpul', tagihan: 2000, diterima: 1500, metode: 'scan_qr' }),
    ).toHaveProperty('status');
  });

  it('sebagian hanya untuk 0 < diterima < tagihan', () => {
    expect(
      periksaPencatatan({ status: 'sebagian', tagihan: 2000, diterima: 1000, metode: 'scan_qr', catatan: 'kurang' }),
    ).toEqual({});
    expect(
      periksaPencatatan({ status: 'sebagian', tagihan: 2000, diterima: 2000, metode: 'scan_qr' }),
    ).toHaveProperty('status');
    expect(
      periksaPencatatan({ status: 'sebagian', tagihan: 2000, diterima: 0, metode: 'scan_qr' }),
    ).toHaveProperty('status');
  });

  it('belum bayar / tidak ada penghuni wajib nominal 0', () => {
    expect(
      periksaPencatatan({ status: 'belum_bayar', tagihan: 2000, diterima: 0, metode: 'scan_qr' }),
    ).toEqual({});
    expect(
      periksaPencatatan({ status: 'tidak_ada_penghuni', tagihan: 2000, diterima: 500, metode: 'scan_qr' }),
    ).toHaveProperty('status');
  });

  it('catatan wajib untuk input manual', () => {
    const g = periksaPencatatan({
      status: 'terkumpul',
      tagihan: 2000,
      diterima: 2000,
      metode: 'manual',
      catatan: '  ',
    });
    expect(g.catatan?.[0]).toContain('tanpa scan QR');
    expect(
      periksaPencatatan({
        status: 'terkumpul',
        tagihan: 2000,
        diterima: 2000,
        metode: 'manual',
        catatan: 'bayar tunai',
      }),
    ).toEqual({});
  });

  it('catatan wajib bila nominal beda dari tagihan (selain status nol)', () => {
    const g = periksaPencatatan({
      status: 'terkumpul',
      tagihan: 2000,
      diterima: 8000,
      metode: 'scan_qr',
    });
    expect(g.catatan?.[0]).toContain('berbeda dari tagihan');
    // Status wajib nol tidak memicu kewajiban catatan.
    expect(
      periksaPencatatan({ status: 'belum_bayar', tagihan: 2000, diterima: 0, metode: 'scan_qr' }),
    ).toEqual({});
  });
});

describe('catatanWajib & saran status', () => {
  it('mengikuti aturan metode dan selisih nominal', () => {
    expect(catatanWajib({ status: 'terkumpul', tagihan: 2000, diterima: 2000, metode: 'manual' })).toBe(true);
    expect(catatanWajib({ status: 'terkumpul', tagihan: 2000, diterima: 2000, metode: 'scan_qr' })).toBe(false);
    expect(catatanWajib({ status: 'sebagian', tagihan: 2000, diterima: 1000, metode: 'scan_qr' })).toBe(true);
  });

  it('sarankanStatus dan pilihanStatus', () => {
    expect(sarankanStatus(2000, 2000)).toBe('terkumpul');
    expect(sarankanStatus(2000, 500)).toBe('sebagian');
    expect(sarankanStatus(2000, 0)).toBe('belum_bayar');
    expect(sarankanStatus(0, 0)).toBe('terkumpul');
    expect(pilihanStatus(2000, 0)).toEqual(['belum_bayar', 'tidak_ada_penghuni']);
    expect(pilihanStatus(0, 0)).toEqual(['terkumpul', 'belum_bayar', 'tidak_ada_penghuni']);
    expect(pilihanStatus(2000, 2000)).toEqual(['terkumpul']);
  });
});

describe('tampilan posisi lunas', () => {
  it('pecahan progres dan teks progres', () => {
    expect(pecahanProgres({ ...lunas, total: 4000 })).toBe(0.5);
    expect(pecahanProgres({ ...lunas, total: 12000 })).toBe(1);
    expect(pecahanProgres({ ...lunas, target: 0, total: 0 })).toBe(1);
    expect(teksProgres({ ...lunas, total: 6000 })).toBe('Rp 6.000 / Rp 8.000');
  });

  it('konfirmasi bulan depan hanya untuk rumah lunas + nominal positif', () => {
    expect(perluKonfirmasiBulanDepan(lunas, 2000)).toBe(true);
    expect(perluKonfirmasiBulanDepan(lunas, 0)).toBe(false);
    expect(perluKonfirmasiBulanDepan({ ...lunas, lunas: false }, 2000)).toBe(false);
    expect(perluKonfirmasiBulanDepan(null, 2000)).toBe(false);
  });

  it('label tombol simpan berubah pada kondisi yang sama dengan dialog', () => {
    expect(labelTombolSimpan(lunas, { ubah: false, nominalDiterima: 2000 })).toBe(
      'Catat untuk Bulan Depan',
    );
    expect(labelTombolSimpan(lunas, { ubah: true, nominalDiterima: 2000 })).toBe('Simpan');
    expect(labelTombolSimpan(lunas, { ubah: false, nominalDiterima: 0 })).toBe('Simpan');
  });

  it('isi dialog konfirmasi menyebut bulan berjalan dan bulan depan', () => {
    const isi = isiKonfirmasiBulanDepan(lunas, 2000);
    expect(isi).toContain('SUDAH LUNAS November 2026');
    expect(isi).toContain('Rp 2.000');
    expect(isi).toContain('Desember 2026');
  });
});
