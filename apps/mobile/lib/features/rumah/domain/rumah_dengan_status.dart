import '../../../core/database/app_database.dart';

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
  const RumahDenganStatus({required this.rumah, required this.status, this.zonaNama, this.pencatatanSaya});

  final RumahLokalData rumah;
  final StatusCatatRumah status;
  final String? zonaNama;
  final PencatatanLokalData? pencatatanSaya;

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
