import '../../../core/database/app_database.dart';
import '../../absensi/domain/konteks_tugas.dart';

/// Data layar beranda (AP-02), seluruhnya dari SQLite lokal.
class RingkasanBeranda {
  const RingkasanBeranda({
    required this.hariIni,
    required this.periode,
    required this.jadwal,
    required this.rumahTercatat,
    required this.totalRumah,
    required this.jumlahCatatanSaya,
    required this.totalUangSaya,
  });

  final String hariIni;
  final PeriodeLokalData? periode;

  /// Jadwal hari ini + tugas malam kemarin yang belum absen pulang.
  final List<KonteksTugas> jadwal;

  /// Rumah yang sudah dicatat (oleh siapa pun) pada periode berjalan.
  final int rumahTercatat;
  final int totalRumah;
  final int jumlahCatatanSaya;

  /// Total uang diterima dari pencatatan sendiri yang aktif pada periode berjalan.
  final int totalUangSaya;
}
