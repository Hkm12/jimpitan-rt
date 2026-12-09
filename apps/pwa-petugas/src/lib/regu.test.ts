import { describe, expect, it } from 'vitest';
import { anggotaTerurut, keadaanSerahkan, keteranganRumahDitarik, rumahBelumDitarik, rumahOleh, saringRumahRegu } from './regu';
import type { ReguResponsData, RumahReguData } from './types';

function rumah(ubah: Partial<RumahReguData> = {}): RumahReguData {
  return {
    rumah_id: 'rumah-1',
    kode_rumah: 'A1',
    alamat: 'Jl. Kenanga',
    nama_kepala_keluarga: 'Budi',
    nominal_default: 2000,
    status_hunian: 'dihuni',
    sudah_ditarik: false,
    ada_konflik: false,
    pencatatan: null,
    ...ubah,
  };
}

const daftar: RumahReguData[] = [
  rumah(),
  rumah({
    rumah_id: 'rumah-2',
    kode_rumah: 'A2',
    alamat: 'Jl. Melati',
    nama_kepala_keluarga: 'Sari',
    sudah_ditarik: true,
    pencatatan: {
      id: 'p1',
      status: 'terkumpul',
      nominal_tagihan: 2000,
      nominal_diterima: 2000,
      metode_input: 'scan_qr',
      dicatat_at: null,
      petugas: { id: 'ptg-1', kode_petugas: '009AP', nama: 'Hakim', ketua_zona: null },
    },
  }),
  rumah({
    rumah_id: 'rumah-3',
    kode_rumah: 'B1',
    alamat: null,
    nama_kepala_keluarga: null,
    sudah_ditarik: true,
    pencatatan: {
      id: 'p2',
      status: 'sebagian',
      nominal_tagihan: 2000,
      nominal_diterima: 1000,
      metode_input: 'manual',
      dicatat_at: null,
      petugas: { id: 'ptg-2', kode_petugas: '010AP', nama: 'Joko', ketua_zona: null },
    },
  }),
];

describe('saringRumahRegu', () => {
  it('filter semua/belum/sudah mengikuti status tarik', () => {
    expect(saringRumahRegu(daftar, 'semua')).toHaveLength(3);
    expect(saringRumahRegu(daftar, 'belum').map((r) => r.kode_rumah)).toEqual(['A1']);
    expect(saringRumahRegu(daftar, 'sudah').map((r) => r.kode_rumah)).toEqual(['A2', 'B1']);
  });

  it('pencarian cocok pada kode, alamat, nama KK, dan nama pencatat', () => {
    expect(saringRumahRegu(daftar, 'semua', 'kenanga').map((r) => r.kode_rumah)).toEqual(['A1']);
    expect(saringRumahRegu(daftar, 'semua', 'SARI').map((r) => r.kode_rumah)).toEqual(['A2']);
    expect(saringRumahRegu(daftar, 'semua', 'joko').map((r) => r.kode_rumah)).toEqual(['B1']);
    expect(saringRumahRegu(daftar, 'semua', 'tidak-ada')).toHaveLength(0);
  });

  it('pencarian digabung dengan filter', () => {
    expect(saringRumahRegu(daftar, 'belum', 'hakim')).toHaveLength(0);
    expect(saringRumahRegu(daftar, 'sudah', 'hakim').map((r) => r.kode_rumah)).toEqual(['A2']);
    expect(saringRumahRegu(daftar, 'sudah', '  ')).toHaveLength(2);
  });
});

function responsRegu(ubah: Partial<ReguResponsData> = {}): ReguResponsData {
  return {
    regu: {
      nama: 'Zona A',
      tanggal_tugas: '2026-12-05',
      status: 'berlangsung',
      zona: { nama: 'Zona A' },
      periode: { kode: '2026-W49' },
    },
    ringkasan: {
      jumlah_rumah: 10,
      sudah_ditarik: 7,
      belum_ditarik: 3,
      selesai: false,
      bisa_serahkan: false,
      total_tagihan: 20000,
      total_diterima: 14000,
      per_status: {},
      jumlah_konflik: 0,
      anggota_total: 3,
      anggota_sudah_absen: 3,
      anggota_sudah_serah: 0,
      anggota_diverifikasi: 0,
    },
    anggota: [],
    rumah: [],
    setoran: [],
    serahan: null,
    tugas_saya_id: 'tugas-1',
    waktu_server: null,
    ...ubah,
  };
}

describe('keadaanSerahkan', () => {
  it('menunggu bila rumah belum semua tercatat', () => {
    expect(keadaanSerahkan(responsRegu())).toBe('menunggu');
  });

  it('bisa bila server menyatakan bisa_serahkan', () => {
    const d = responsRegu();
    d.ringkasan = { ...d.ringkasan, belum_ditarik: 0, selesai: true, bisa_serahkan: true };
    expect(keadaanSerahkan(d)).toBe('bisa');
  });

  it('semua_serah bila seluruh anggota menyerahkan sendiri-sendiri tanpa catatan serahan', () => {
    const d = responsRegu();
    d.ringkasan = { ...d.ringkasan, anggota_sudah_serah: 3 };
    expect(keadaanSerahkan(d)).toBe('semua_serah');
  });

  it('sudah bila ada catatan serahan bersama (mengalahkan keadaan lain)', () => {
    const d = responsRegu({
      serahan: {
        id: 'serahan-1',
        diserahkan_oleh: { id: 'ptg-1', kode_petugas: '009AP', nama: 'Hakim' },
        jumlah_tugas: 3,
        total_tercatat: 20000,
        ada_foto: false,
        dibuat_at: '2026-12-05T14:30:00+07:00',
      },
    });
    d.ringkasan = { ...d.ringkasan, anggota_sudah_serah: 3, bisa_serahkan: false };
    expect(keadaanSerahkan(d)).toBe('sudah');
  });
});

describe('rekap gabungan — pengurutan & pengelompokan', () => {
  function anggota(tugasId: string, petugasId: string, nama: string) {
    return {
      tugas_id: tugasId,
      petugas: { id: petugasId, kode_petugas: 'P', nama, ketua_zona: null },
      status_tugas: 'berlangsung',
      absensi: {
        status: 'masuk',
        waktu_masuk: '2026-12-05T12:00:00+07:00',
        waktu_pulang: null,
        dihitung_hadir: true,
        konfirmasi_manual: false,
      },
      jumlah_rumah: 0,
      total_diterima: 0,
      jumlah_konflik: 0,
      uang_diserahkan: null,
      diserahkan_at: null,
    };
  }

  it('anggotaTerurut menaruh blok sendiri paling atas walau server menaruhnya terakhir', () => {
    const d = responsRegu({
      anggota: [anggota('tugas-2', 'ptg-2', 'Joko'), anggota('tugas-1', 'ptg-1', 'Hakim')],
    });
    expect(anggotaTerurut(d).map((a) => a.petugas.nama)).toEqual(['Hakim', 'Joko']);
  });

  it('rumahOleh mengelompokkan per pencatat; rumahBelumDitarik terpisah', () => {
    const d = responsRegu({ rumah: daftar });
    expect(rumahOleh(d, 'ptg-1').map((r) => r.kode_rumah)).toEqual(['A2']);
    expect(rumahOleh(d, 'ptg-2').map((r) => r.kode_rumah)).toEqual(['B1']);
    expect(rumahBelumDitarik(d).map((r) => r.kode_rumah)).toEqual(['A1']);
  });
});

describe('keteranganRumahDitarik — paritas BarisRumahRegu Android (2026-12-09)', () => {
  const tercatat = (ubah: Partial<RumahReguData> = {}): RumahReguData =>
    rumah({
      sudah_ditarik: true,
      pencatatan: {
        id: 'p1',
        status: 'terkumpul',
        nominal_tagihan: 2000,
        nominal_diterima: 2000,
        metode_input: 'scan_qr',
        dicatat_at: '2026-12-09T19:45:00+07:00',
        petugas: { id: 'ptg-1', kode_petugas: 'P001', nama: 'Hakim', ketua_zona: null },
      },
      ...ubah,
    });

  it('rumah tercatat rekan: nama penarik + rincian nominal · label status · jam', () => {
    expect(keteranganRumahDitarik(tercatat(), 'ptg-2')).toEqual({
      penarik: 'Hakim',
      rincian: 'Rp 2.000 · Terkumpul · 19.45',
    });
  });

  it('rumah tercatat penampil sendiri disebut "Anda" (mode pantau: selalu nama)', () => {
    expect(keteranganRumahDitarik(tercatat(), 'ptg-1')?.penarik).toBe('Anda');
    expect(keteranganRumahDitarik(tercatat(), null)?.penarik).toBe('Hakim');
  });

  it('tanpa jam pencatatan: rincian hanya nominal · status; status lain memakai labelnya', () => {
    const r = tercatat();
    r.pencatatan = { ...r.pencatatan!, status: 'belum_bayar', nominal_diterima: 0, dicatat_at: null };
    expect(keteranganRumahDitarik(r, null)).toEqual({
      penarik: 'Hakim',
      rincian: 'Rp 0 · Belum bayar',
    });
  });

  it('rumah belum ditarik → null (baris tidak berubah)', () => {
    expect(keteranganRumahDitarik(rumah(), 'ptg-1')).toBeNull();
  });
});
