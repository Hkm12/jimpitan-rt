import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/http';
import { hitungSetoran, kelayakanSetor, persen, petakanGalatSetoran, saringRumah } from './lib';
import { buatAnggota, buatRumah } from './uji-data';

const budi = buatAnggota({ tugas_id: 't1', nama: 'Budi', total_diterima: 4000, uang_diserahkan: 4000 });
const siti = buatAnggota({ tugas_id: 't2', nama: 'Siti', total_diterima: 1000, uang_diserahkan: 1500 });
const andi = buatAnggota({ tugas_id: 't3', nama: 'Andi', status_tugas: 'berlangsung', total_diterima: 2000, uang_diserahkan: null });

describe('hitungSetoran', () => {
  it('menjumlah total tercatat anggota terpilih dan selisih terhadap uang dihitung', () => {
    expect(hitungSetoran([budi, siti, andi], new Set(['t1', 't2']), 4500)).toEqual({ jumlah: 2, total: 5000, diserahkan: 5500, selisih: -500 });
    expect(hitungSetoran([budi, siti, andi], new Set(['t1']), 4000).selisih).toBe(0);
    expect(hitungSetoran([budi, siti], new Set(), null)).toEqual({ jumlah: 0, total: 0, diserahkan: 0, selisih: null });
  });
});

describe('kelayakanSetor', () => {
  it('hanya tugas diserahkan tanpa konflik yang boleh disetor, beserta alasannya', () => {
    expect(kelayakanSetor(budi)).toEqual({ bisa: true, alasan: null });
    expect(kelayakanSetor(andi)).toEqual({ bisa: false, alasan: 'Belum menyerahkan uang' });
    expect(kelayakanSetor({ ...andi, absensi: null }).alasan).toBe('Belum absen');
    expect(kelayakanSetor({ ...budi, status_tugas: 'diverifikasi' }).alasan).toBe('Sudah diverifikasi');
    expect(kelayakanSetor({ ...budi, jumlah_konflik: 2 })).toEqual({ bisa: false, alasan: '2 pencatatan konflik belum diselesaikan' });
  });
});

describe('saringRumah', () => {
  const rumah = [buatRumah('A-01', 'Budi'), buatRumah('A-02', null), buatRumah('A-03', 'Siti')];
  it('menyaring semua / belum / sudah ditarik', () => {
    expect(saringRumah(rumah, 'semua').map((r) => r.kode_rumah)).toEqual(['A-01', 'A-02', 'A-03']);
    expect(saringRumah(rumah, 'belum').map((r) => r.kode_rumah)).toEqual(['A-02']);
    expect(saringRumah(rumah, 'sudah').map((r) => r.kode_rumah)).toEqual(['A-01', 'A-03']);
  });
  it('mencari berdasarkan kode, alamat, KK, atau nama pencatat', () => {
    expect(saringRumah(rumah, 'semua', 'siti').map((r) => r.kode_rumah)).toEqual(['A-03']);
    expect(saringRumah(rumah, 'sudah', 'a-02')).toEqual([]);
  });
});

describe('petakanGalatSetoran', () => {
  it('memetakan TUGAS_BELUM_DISERAHKAN ke tugas_ids anggota', () => {
    const g = petakanGalatSetoran(new ApiError(409, 'TUGAS_BELUM_DISERAHKAN', 'Tugas berikut belum diserahkan: Siti.', { tugas_ids: ['t2'] }));
    expect(g.perTugas).toEqual({ t2: 'Belum diserahkan atau sudah diverifikasi' });
    expect(g.pesan).toBe('Tugas berikut belum diserahkan: Siti.');
  });
  it('mengambil galat field catatan dari VALIDASI_GAGAL', () => {
    const g = petakanGalatSetoran(new ApiError(422, 'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', { catatan: ['Catatan wajib diisi.'] }));
    expect(g.galatCatatan).toBe('Catatan wajib diisi.');
    expect(g.perTugas).toEqual({});
  });
  it('persen aman untuk penyebut nol', () => {
    expect(persen(1, 3)).toBe(33);
    expect(persen(1, 0)).toBe(0);
  });
});
