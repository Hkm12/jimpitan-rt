import '../../../core/database/app_database.dart';
import '../../absensi/domain/konteks_tugas.dart';

/// Progres pencatatan periode berjalan untuk satu zona (Kunci Zona, 2026-12-09):
/// Beranda menampilkan pecahan per zona, BUKAN satu angka gabungan seluruh rumah.
class ProgresZona {
  const ProgresZona({required this.zonaId, required this.nama, required this.tercatat, required this.total});

  final String zonaId;
  final String nama;

  /// Rumah unik di zona ini yang sudah punya pencatatan berlaku pada periode berjalan.
  final int tercatat;

  /// Total rumah aktif di zona ini.
  final int total;

  double get rasio => total == 0 ? 0.0 : tercatat / total;
}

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
    this.progresPerZona = const [],
    this.zonaSayaId,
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

  /// Progres periode berjalan dipecah per zona (urutan zona, lalu nama).
  final List<ProgresZona> progresPerZona;

  /// Zona penempatan permanen petugas yang login (dari profil), untuk penanda
  /// "Zona Saya" pada progres per zona; null bila profil belum memuatnya.
  final String? zonaSayaId;
}
