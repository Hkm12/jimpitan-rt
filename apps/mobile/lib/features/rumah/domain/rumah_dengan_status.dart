import '../../../core/database/app_database.dart';
import '../../lunas_bulanan/domain/status_lunas.dart';

enum StatusCatatRumah {
  belum('Belum dicatat'),
  sudahSaya('Sudah dicatat'),
  sudahLain('Dicatat petugas lain'),
  konflik('Konflik');

  const StatusCatatRumah(this.label);
  final String label;
}

/// Rumah aktif dengan penanda sudah/belum dicatat pada periode berjalan (AP-06).
class RumahDenganStatus {
  const RumahDenganStatus({
    required this.rumah,
    required this.status,
    this.zonaNama,
    this.pencatatanSaya,
    this.namaPencatatLain,
    this.lunas,
  });

  final RumahLokalData rumah;
  final StatusCatatRumah status;
  final String? zonaNama;
  final PencatatanLokalData? pencatatanSaya;

  /// Status lunas bulanan rumah ini (null = belum ada data dari server).
  final StatusLunasRumah? lunas;

  /// Nama petugas lain yang sudah mencatat rumah ini (dari pull, K-36); null bila tidak ada
  /// atau server lama belum mengirim nama.
  final String? namaPencatatLain;

  /// Label penanda di daftar: "Ditarik oleh Siti" untuk rumah yang dicatat petugas lain.
  String get labelStatus => switch (status) {
    StatusCatatRumah.sudahLain when namaPencatatLain != null => 'Ditarik oleh $namaPencatatLain',
    StatusCatatRumah.konflik when namaPencatatLain != null => 'Konflik · juga dicatat $namaPencatatLain',
    _ => status.label,
  };

  bool cocok(String cari) {
    if (cari.trim().isEmpty) return true;
    final c = cari.trim().toLowerCase();
    return [
      rumah.kodeRumah,
      rumah.namaKepalaKeluarga,
      rumah.alamat,
      rumah.nomorRumah,
      zonaNama,
    ].whereType<String>().any((s) => s.toLowerCase().contains(c));
  }
}
