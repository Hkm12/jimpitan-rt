import type { AnggotaRegu, Regu, RumahRegu } from './types';

/** Data contoh regu untuk tes (Sabtu, Regu Blok A). */
export function buatAnggota(ubah: Partial<AnggotaRegu> & { tugas_id: string; nama: string }): AnggotaRegu {
  const { nama, ...sisa } = ubah;
  return {
    petugas: { id: `p-${ubah.tugas_id}`, kode_petugas: `PTG-${ubah.tugas_id}`, nama },
    status_tugas: 'diserahkan',
    absensi: { status: 'selesai', waktu_masuk: '2026-11-21T19:00:00+07:00', waktu_pulang: '2026-11-21T21:00:00+07:00' },
    jumlah_rumah: 2,
    total_diterima: 4000,
    jumlah_konflik: 0,
    uang_diserahkan: 4000,
    diserahkan_at: '2026-11-21T21:00:00+07:00',
    ...sisa,
  };
}

export function buatRumah(kode: string, pencatat: string | null, ubah: Partial<RumahRegu> = {}): RumahRegu {
  return {
    rumah_id: `r-${kode}`,
    kode_rumah: kode,
    alamat: `Jl. Mawar ${kode}`,
    nama_kepala_keluarga: `KK ${kode}`,
    nominal_default: 2000,
    status_hunian: 'dihuni',
    sudah_ditarik: pencatat !== null,
    ada_konflik: false,
    pencatatan:
      pencatat === null
        ? null
        : {
            id: `c-${kode}`,
            status: 'terkumpul',
            nominal_tagihan: 2000,
            nominal_diterima: 2000,
            metode_input: 'scan_qr',
            dicatat_at: '2026-11-21T19:30:00+07:00',
            petugas: { id: 'p', kode_petugas: 'PTG', nama: pencatat },
          },
    ...ubah,
  };
}

export function buatRegu(anggota: AnggotaRegu[], rumah: RumahRegu[] = []): Regu {
  const total = anggota.reduce((n, a) => n + a.total_diterima, 0);
  return {
    regu: {
      nama: 'Blok A',
      tanggal_tugas: '2026-11-21',
      zona: { id: 'z-a', nama: 'Blok A', urutan: 1 },
      periode: { id: 'per-1', kode: '2026-W47', status: 'dibuka' },
      status: 'berlangsung',
    },
    ringkasan: {
      jumlah_rumah: rumah.length,
      sudah_ditarik: rumah.filter((r) => r.sudah_ditarik).length,
      belum_ditarik: rumah.filter((r) => !r.sudah_ditarik).length,
      total_tagihan: total,
      total_diterima: total,
      per_status: {},
      jumlah_konflik: 0,
      anggota_total: anggota.length,
      anggota_sudah_absen: anggota.length,
      anggota_sudah_serah: anggota.filter((a) => a.status_tugas !== 'berlangsung').length,
      anggota_diverifikasi: 0,
    },
    anggota,
    rumah,
    setoran: [],
    waktu_server: '2026-11-21T21:30:00+07:00',
  };
}
