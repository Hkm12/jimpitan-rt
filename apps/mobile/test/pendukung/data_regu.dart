import 'palsu.dart';

const _budi = {'id': 'pt-budi', 'kode_petugas': 'P001', 'nama': 'Budi'};
const _siti = {'id': 'pt-siti', 'kode_petugas': 'P002', 'nama': 'Siti'};
const tugasSitiUji = '30000000-0000-4000-8000-000000000002';

/// Bentuk respons `GET /mobile/tugas/{id}/regu` (PenentuRegu::ringkasan + tugas_saya_id),
/// skenario ReguTest: Budi mencatat A-01 (2000), Siti A-02 (1000, sebagian), A-03 belum.
Map<String, dynamic> responsRegu() => {
  'regu': {
    'nama': 'Blok A',
    'periode': {'id': Uji.periode, 'kode': '2026-W47', 'status': 'dibuka'},
    'tanggal_tugas': '2026-11-16',
    'zona': {'id': Uji.zona, 'nama': 'Blok A', 'urutan': 1},
    'status': 'berlangsung',
  },
  'ringkasan': {
    'jumlah_rumah': 3,
    'sudah_ditarik': 2,
    'belum_ditarik': 1,
    'total_tagihan': 4000,
    'total_diterima': 3000,
    'per_status': {'terkumpul': 1, 'sebagian': 1, 'belum_bayar': 0, 'tidak_ada_penghuni': 0},
    'jumlah_konflik': 0,
    'anggota_total': 2,
    'anggota_sudah_absen': 2,
    'anggota_sudah_serah': 0,
    'anggota_diverifikasi': 0,
  },
  'anggota': [
    {
      'tugas_id': Uji.tugas,
      'petugas': _budi,
      'status_tugas': 'berlangsung',
      'absensi': {
        'status': 'masuk',
        'waktu_masuk': '2026-11-16T19:00:00+07:00',
        'waktu_pulang': null,
        'dihitung_hadir': true,
        'konfirmasi_manual': false,
      },
      'jumlah_rumah': 1,
      'total_diterima': 2000,
      'jumlah_konflik': 0,
      'uang_diserahkan': null,
      'diserahkan_at': null,
    },
    {
      'tugas_id': tugasSitiUji,
      'petugas': _siti,
      'status_tugas': 'diserahkan',
      'absensi': {
        'status': 'selesai',
        'waktu_masuk': '2026-11-16T19:00:00+07:00',
        'waktu_pulang': '2026-11-16T21:00:00+07:00',
        'dihitung_hadir': true,
        'konfirmasi_manual': false,
      },
      'jumlah_rumah': 1,
      'total_diterima': 1000,
      'jumlah_konflik': 0,
      'uang_diserahkan': 1000,
      'diserahkan_at': '2026-11-16T21:05:00+07:00',
    },
  ],
  'rumah': [
    {
      'rumah_id': Uji.rumahA,
      'kode_rumah': 'A-01',
      'alamat': 'Jl. Mawar 1',
      'nama_kepala_keluarga': 'Pak Ahmad',
      'nominal_default': 2000,
      'status_hunian': 'dihuni',
      'sudah_ditarik': true,
      'ada_konflik': false,
      'pencatatan': {
        'id': 'p-budi-1',
        'status': 'terkumpul',
        'nominal_tagihan': 2000,
        'nominal_diterima': 2000,
        'metode_input': 'scan_qr',
        'dicatat_at': '2026-11-16T19:30:00+07:00',
        'petugas': _budi,
      },
    },
    {
      'rumah_id': Uji.rumahB,
      'kode_rumah': 'A-02',
      'alamat': null,
      'nama_kepala_keluarga': 'Bu Sri',
      'nominal_default': 2000,
      'status_hunian': 'dihuni',
      'sudah_ditarik': true,
      'ada_konflik': false,
      'pencatatan': {
        'id': 'p-siti-1',
        'status': 'sebagian',
        'nominal_tagihan': 2000,
        'nominal_diterima': 1000,
        'metode_input': 'manual',
        'dicatat_at': '2026-11-16T19:40:00+07:00',
        'petugas': _siti,
      },
    },
    {
      'rumah_id': 'r-a03',
      'kode_rumah': 'A-03',
      'alamat': null,
      'nama_kepala_keluarga': null,
      'nominal_default': 2000,
      'status_hunian': 'kosong',
      'sudah_ditarik': false,
      'ada_konflik': false,
      'pencatatan': null,
    },
  ],
  'setoran': <Object>[],
  'waktu_server': '2026-11-16T20:00:00+07:00',
  'tugas_saya_id': Uji.tugas,
};

/// Bentuk respons `GET /mobile/zona-saya` (MobileZonaSayaController@index): A-01 resmi
/// terbayar 4000 (kurang 4000), A-02 lunas 8000; resmi s.d. penarikan 14 Nov 2026.
Map<String, dynamic> responsZonaSaya() => {
  'zona': {'id': Uji.zona, 'nama': 'Blok A', 'urutan': 1},
  'tahun': 2026,
  'bulan': 11,
  'target': 8000,
  'data_resmi_sampai': '2026-11-14',
  'ringkasan': {'total_rumah': 2, 'jumlah_lunas': 1, 'total_terkumpul': 12000},
  'rumah': [
    {
      'rumah': {
        'id': Uji.rumahA,
        'kode_rumah': 'A-01',
        'alamat': 'Jl. Mawar 1',
        'nomor_rumah': null,
        'nama_kepala_keluarga': 'Pak Ahmad',
      },
      'target': 8000,
      'saldo_awal': 0,
      'terbayar_bulan_ini': 4000,
      'total': 4000,
      'kurang': 4000,
      'lunas': false,
      'status': 'belum_lunas',
      'saldo_bulan_depan': 0,
    },
    {
      'rumah': {
        'id': Uji.rumahB,
        'kode_rumah': 'A-02',
        'alamat': null,
        'nomor_rumah': null,
        'nama_kepala_keluarga': 'Bu Sri',
      },
      'target': 8000,
      'saldo_awal': 0,
      'terbayar_bulan_ini': 8000,
      'total': 8000,
      'kurang': 0,
      'lunas': true,
      'status': 'mencapai_target',
      'saldo_bulan_depan': 0,
    },
  ],
};

/// Bentuk respons `GET /mobile/zona-saya/rumah/{id}` untuk A-01: dua minggu terverifikasi.
Map<String, dynamic> responsZonaSayaRumah() => {
  ...(responsZonaSaya()['rumah'] as List).first as Map<String, dynamic>,
  'tahun': 2026,
  'bulan': 11,
  'data_resmi_sampai': '2026-11-14',
  'riwayat': [
    {
      'id': 'p-zona-1',
      'periode': {
        'id': Uji.periode,
        'kode': '2026-W46',
        'tanggal_mulai': '2026-11-09',
        'tanggal_selesai': '2026-11-15',
      },
      'tanggal_tugas': '2026-11-14',
      'status': 'terkumpul',
      'nominal_tagihan': 2000,
      'nominal_diterima': 2000,
      'petugas': {'id': 'pt-budi', 'kode_petugas': 'P001', 'nama': 'Budi'},
    },
    {
      'id': 'p-zona-2',
      'periode': {
        'id': Uji.periode,
        'kode': '2026-W45',
        'tanggal_mulai': '2026-11-02',
        'tanggal_selesai': '2026-11-08',
      },
      'tanggal_tugas': '2026-11-07',
      'status': 'terkumpul',
      'nominal_tagihan': 2000,
      'nominal_diterima': 2000,
      'petugas': {'id': 'pt-siti', 'kode_petugas': 'P002', 'nama': 'Siti'},
    },
  ],
};
