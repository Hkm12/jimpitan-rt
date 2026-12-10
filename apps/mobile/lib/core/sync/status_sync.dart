/// Konstanta status yang dipakai lintas fitur.
library;

/// Status sinkron pencatatan di HP (AP-07).
abstract final class StatusSync {
  static const tertunda = 'tertunda';
  static const terkirim = 'terkirim';
  static const konflik = 'konflik';
  static const ditolak = 'ditolak';
}

/// Status teknis pencatatan dari server (A-24).
abstract final class StatusData {
  static const aktif = 'aktif';
  static const konflik = 'konflik';
  static const dibatalkan = 'dibatalkan';
}

/// Hasil per item push (docs/05 §6.1).
abstract final class HasilPush {
  static const diterima = 'diterima';
  static const duplikat = 'duplikat';
  static const konflik = 'konflik';
  static const ditolak = 'ditolak';
  static const tunda = 'tunda';
}

abstract final class JenisOutbox {
  static const pencatatan = 'pencatatan';
  static const absensi = 'absensi';
}

/// Siklus tugas (A-31).
abstract final class StatusTugas {
  static const berlangsung = 'berlangsung';
  static const diserahkan = 'diserahkan';
  static const diverifikasi = 'diverifikasi';
  static const ditolak = 'ditolak';
  static const dibatalkan = 'dibatalkan';

  /// Ditutup otomatis oleh server setelah hari tugas berakhir (Sabtu 24:00, 2026-12-10).
  static const ditutup = 'ditutup';

  /// Petugas masih boleh menambah/mengubah pencatatan (A-27).
  static bool bisaDiubahPetugas(String status) => status == berlangsung || status == ditolak;

  static String label(String status) => switch (status) {
    berlangsung => 'Berlangsung',
    diserahkan => 'Diserahkan, menunggu verifikasi',
    diverifikasi => 'Diverifikasi',
    ditolak => 'Ditolak Admin — perlu revisi',
    dibatalkan => 'Dibatalkan',
    ditutup => 'Ditutup otomatis',
    _ => status,
  };
}
