import { describe, expect, it } from 'vitest';
import {
  hitungRekapLokal,
  konteksRelevan,
  konteksUntukMencatat,
  periodeBerjalan,
  ringkasanProgres,
  rumahDariKode,
  rumahDariQr,
  statusCatatRumah,
} from './konteks';
import type { PencatatanSayaPull, PullData } from './types';
import { buatEntri, buatEntriBatalkan, type DrafPencatatan } from './outbox';

function pullDasar(ubah: Partial<PullData> = {}): PullData {
  return {
    cursor: '2026-12-04T00:00:00.000Z',
    snapshot_penuh: true,
    waktu_server: '2026-12-04T14:00:00+07:00',
    epoch_ms: 0,
    pengaturan: { rt_nama: 'RT 01', versi_minimum: null, prefix_qr: 'JRT-', target_bulanan: 8000 },
    lunas_bulanan: [
      {
        rumah_id: 'rumah-1',
        bulan: '2026-12',
        target: 8000,
        saldo_awal: 0,
        terbayar_bulan_ini: 8000,
        total: 8000,
        lunas: true,
        terverifikasi: true,
        saldo_bulan_depan: 0,
      },
    ],
    zona: [{ id: 'zona-1', nama: 'Zona A', urutan: 1, dihapus: false }],
    rumah: [
      {
        id: 'rumah-1',
        kode_rumah: 'A1',
        zona_id: 'zona-1',
        alamat: 'Jl. Kenanga',
        nomor_rumah: '1',
        nama_kepala_keluarga: 'Budi',
        nominal_default: 2000,
        status_hunian: 'dihuni',
        dihapus: false,
      },
      {
        id: 'rumah-2',
        kode_rumah: 'A2',
        zona_id: 'zona-1',
        alamat: 'Jl. Kenanga',
        nomor_rumah: '2',
        nama_kepala_keluarga: 'Sari',
        nominal_default: 2000,
        status_hunian: 'dihuni',
        dihapus: false,
      },
    ],
    qr: [
      { id: 'qr-1', rumah_id: 'rumah-1', isi_qr: 'JRT-TOKEN-ABC', dihapus: false },
      { id: 'qr-2', rumah_id: 'rumah-2', isi_qr: null, dihapus: true },
    ],
    periode: [
      {
        id: 'periode-1',
        kode: '2026-W49',
        tanggal_mulai: '2026-11-30',
        tanggal_selesai: '2026-12-06',
        status: 'dibuka',
        ditutup_at: null,
      },
    ],
    jadwal: [
      {
        id: 'jadwal-1',
        periode_id: 'periode-1',
        tanggal_tugas: '2026-12-04',
        jam_mulai: '19:00',
        jam_selesai: '21:00',
        status: 'terjadwal',
        catatan: null,
        zona: { id: 'zona-1', nama: 'Zona A' },
      },
    ],
    tugas: [
      {
        id: 'tugas-1',
        jadwal_id: 'jadwal-1',
        periode_id: 'periode-1',
        status: 'berlangsung',
        jumlah_rumah: null,
        total_tercatat: null,
        uang_diserahkan: null,
        diserahkan_at: null,
        catatan_petugas: null,
        updated_at: null,
      },
    ],
    absensi: [],
    pencatatan: [],
    ...ubah,
  };
}

describe('konteks tugas untuk mencatat', () => {
  it('belum bisa mencatat sebelum absen masuk (A-43)', () => {
    const pull = pullDasar();
    expect(konteksUntukMencatat(pull, '2026-12-04')).toBeNull();
    const k = konteksRelevan(pull, '2026-12-04')[0];
    expect(k.alasanTidakBisaMencatat).toContain('absen masuk');
  });

  it('bisa mencatat setelah absen masuk; tugas terkunci bila diserahkan', () => {
    const pull = pullDasar({
      absensi: [
        { id: 'abs-1', jadwal_id: 'jadwal-1', status: 'hadir', waktu_masuk: '2026-12-04T12:00:00Z', waktu_pulang: null },
      ],
    });
    expect(konteksUntukMencatat(pull, '2026-12-04')?.tugas?.id).toBe('tugas-1');

    const terkunci = pullDasar({
      absensi: pull.absensi,
      tugas: [{ ...pull.tugas[0], status: 'diserahkan' }],
    });
    expect(konteksUntukMencatat(terkunci, '2026-12-04')).toBeNull();
    expect(konteksRelevan(terkunci, '2026-12-04')[0].alasanTidakBisaMencatat).toContain('terkunci');
  });

  it('jadwal kemarin yang belum pulang masih relevan', () => {
    const pull = pullDasar({
      jadwal: [{ ...pullDasar().jadwal[0], tanggal_tugas: '2026-12-03' }],
      absensi: [
        { id: 'abs-1', jadwal_id: 'jadwal-1', status: 'hadir', waktu_masuk: '2026-12-03T12:00:00Z', waktu_pulang: null },
      ],
    });
    expect(konteksRelevan(pull, '2026-12-04')).toHaveLength(1);
    const sudahPulang = pullDasar({
      jadwal: pull.jadwal,
      absensi: [
        { id: 'abs-1', jadwal_id: 'jadwal-1', status: 'hadir', waktu_masuk: '2026-12-03T12:00:00Z', waktu_pulang: '2026-12-03T14:00:00Z' },
      ],
    });
    expect(konteksRelevan(sudahPulang, '2026-12-04')).toHaveLength(0);
  });
});

describe('pencarian rumah', () => {
  it('dari isi QR dan dari kode rumah', () => {
    const pull = pullDasar();
    expect(rumahDariQr(pull, 'JRT-TOKEN-ABC')?.id).toBe('rumah-1');
    expect(rumahDariQr(pull, 'TIDAK-DIKENAL')).toBeNull();
    expect(rumahDariKode(pull, 'a2')?.id).toBe('rumah-2');
    expect(rumahDariKode(pull, 'ZZ')).toBeNull();
  });
});

describe('status catat rumah & rekap lokal', () => {
  const draf: DrafPencatatan = {
    id: 'eeeeeeee-0000-4000-8000-000000000000',
    tugasId: 'tugas-1',
    rumahId: 'rumah-2',
    qrToken: null,
    nominalTagihan: 2000,
    nominalDiterima: 2000,
    status: 'terkumpul',
    metodeInput: 'manual',
    catatan: 'tunai',
    dicatatAt: new Date('2026-12-04T12:00:00Z'),
    versi: 1,
  };

  it('mengenali pencatatan outbox sendiri dan pencatatan petugas lain', () => {
    const pull = pullDasar({
      pencatatan: [
        {
          id: 'p-lain',
          periode_id: 'periode-1',
          rumah_id: 'rumah-1',
          milik_saya: false,
          status_data: 'aktif',
          petugas_kode: '009AP',
          petugas_nama: 'Hakim',
        },
      ],
    });
    const outbox = [buatEntri(draf, new Date())];
    expect(statusCatatRumah(pull, outbox, 'periode-1', 'rumah-2').sayaOutbox?.id).toBe(draf.id);
    expect(statusCatatRumah(pull, outbox, 'periode-1', 'rumah-1').lain?.petugas_nama).toBe('Hakim');
    expect(statusCatatRumah(pull, outbox, 'periode-1', 'rumah-1').sayaServer).toBeNull();
  });

  it('pencatatan server yang sedang dibatalkan (void antre) tidak lagi dianggap tercatat', () => {
    const server: PencatatanSayaPull = {
      id: 'p-saya',
      periode_id: 'periode-1',
      rumah_id: 'rumah-1',
      tugas_id: 'tugas-1',
      milik_saya: true,
      nominal_tagihan: 2000,
      nominal_diterima: 2000,
      status: 'terkumpul',
      metode_input: 'scan_qr',
      catatan: null,
      dicatat_at_perangkat: null,
      versi: 3,
      status_data: 'aktif',
      dibatalkan_via: null,
      alasan_batal: null,
    };
    const pull = pullDasar({ pencatatan: [server] });
    // Tanpa void: tercatat sebagai milik saya dari server.
    expect(statusCatatRumah(pull, [], 'periode-1', 'rumah-1').sayaServer?.id).toBe('p-saya');
    // Dengan item void antre untuk id yang sama: bebas dicatat ulang.
    const outbox = [buatEntriBatalkan(server, new Date())];
    const status = statusCatatRumah(pull, outbox, 'periode-1', 'rumah-1');
    expect(status.sayaServer).toBeNull();
    expect(status.sayaOutbox).toBeNull();
  });

  it('periode berjalan dipilih dari rentang tanggal, cadangan periode dibuka terbaru', () => {
    const pull = pullDasar();
    expect(periodeBerjalan(pull, '2026-12-04')?.id).toBe('periode-1');
    // Di luar semua rentang: jatuh ke periode dibuka terbaru.
    expect(periodeBerjalan(pull, '2027-02-01')?.id).toBe('periode-1');
    const tertutup = pullDasar({
      periode: [{ ...pull.periode[0], status: 'ditutup', ditutup_at: '2026-12-07T00:00:00Z' }],
    });
    expect(periodeBerjalan(tertutup, '2027-02-01')).toBeNull();
    // Rentang tetap dipakai walau periode sudah ditutup.
    expect(periodeBerjalan(tertutup, '2026-12-04')?.id).toBe('periode-1');
  });

  it('ringkasan progres beranda menghitung rumah tercatat & uang saya', () => {
    const pull = pullDasar({
      pencatatan: [
        {
          id: 'p1', periode_id: 'periode-1', rumah_id: 'rumah-1', tugas_id: 'tugas-1', milik_saya: true,
          nominal_tagihan: 2000, nominal_diterima: 2000, status: 'terkumpul', metode_input: 'scan_qr',
          catatan: null, dicatat_at_perangkat: null, versi: 1, status_data: 'aktif', dibatalkan_via: null, alasan_batal: null,
        },
        {
          id: 'p2', periode_id: 'periode-1', rumah_id: 'rumah-1', milik_saya: false,
          status_data: 'aktif', petugas_kode: '010AP', petugas_nama: 'Joko',
        },
        {
          id: 'p3', periode_id: 'periode-1', rumah_id: 'rumah-2', tugas_id: 'tugas-1', milik_saya: true,
          nominal_tagihan: 2000, nominal_diterima: 1000, status: 'sebagian', metode_input: 'manual',
          catatan: null, dicatat_at_perangkat: null, versi: 1, status_data: 'konflik', dibatalkan_via: null, alasan_batal: null,
        },
        {
          id: 'p4', periode_id: 'periode-lain', rumah_id: 'rumah-2', tugas_id: 'tugas-1', milik_saya: true,
          nominal_tagihan: 2000, nominal_diterima: 2000, status: 'terkumpul', metode_input: 'manual',
          catatan: null, dicatat_at_perangkat: null, versi: 1, status_data: 'aktif', dibatalkan_via: null, alasan_batal: null,
        },
      ],
    });
    const r = ringkasanProgres(pull, 'periode-1');
    expect(r.totalRumah).toBe(2);
    // rumah-1 dihitung sekali walau dicatat dua petugas; konflik & periode lain tidak dihitung.
    expect(r.rumahTercatat).toBe(1);
    expect(r.jumlahCatatanSaya).toBe(1);
    expect(r.totalUangSaya).toBe(2000);
    expect(ringkasanProgres(pull, null)).toEqual({
      totalRumah: 2,
      rumahTercatat: 0,
      jumlahCatatanSaya: 0,
      totalUangSaya: 0,
    });
  });

  it('rekap lokal hanya menghitung status_data aktif ke total', () => {
    const pull = pullDasar({
      pencatatan: [
        {
          id: 'p1', periode_id: 'periode-1', rumah_id: 'rumah-1', tugas_id: 'tugas-1', milik_saya: true,
          nominal_tagihan: 2000, nominal_diterima: 2000, status: 'terkumpul', metode_input: 'scan_qr',
          catatan: null, dicatat_at_perangkat: null, versi: 1, status_data: 'aktif', dibatalkan_via: null, alasan_batal: null,
        },
        {
          id: 'p2', periode_id: 'periode-1', rumah_id: 'rumah-2', tugas_id: 'tugas-1', milik_saya: true,
          nominal_tagihan: 2000, nominal_diterima: 2000, status: 'terkumpul', metode_input: 'manual',
          catatan: null, dicatat_at_perangkat: null, versi: 1, status_data: 'konflik', dibatalkan_via: null, alasan_batal: null,
        },
      ],
    });
    const rekap = hitungRekapLokal(pull, [buatEntri(draf, new Date())], 'tugas-1');
    expect(rekap.jumlahRumah).toBe(1);
    expect(rekap.totalDiterima).toBe(2000);
    expect(rekap.jumlahKonflik).toBe(1);
    expect(rekap.jumlahTertunda).toBe(1);
  });
});
