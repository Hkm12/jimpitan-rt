import '../../../core/database/app_database.dart';

/// Hasil mencocokkan isi QR dengan data lokal (AP-04, bisa offline).
sealed class HasilPindai {
  const HasilPindai();
}

/// Bukan QR Jimpitan (prefix bukan `JRT1:`).
class QrFormatTidakDikenal extends HasilPindai {
  const QrFormatTidakDikenal(this.isi);
  final String isi;
}

/// Format benar tetapi token tidak ada di data lokal.
class QrTidakDikenal extends HasilPindai {
  const QrTidakDikenal();
}

/// QR sudah dicabut Admin (A-51).
class QrSudahDicabut extends HasilPindai {
  const QrSudahDicabut(this.rumah);
  final RumahLokalData? rumah;
}

/// QR aktif tetapi rumahnya tidak ada lagi di HP (dihapus / tidak aktif).
class QrRumahTidakAktif extends HasilPindai {
  const QrRumahTidakAktif();
}

class QrCocok extends HasilPindai {
  const QrCocok({required this.rumah, required this.isiQr});
  final RumahLokalData rumah;
  final String isiQr;
}
