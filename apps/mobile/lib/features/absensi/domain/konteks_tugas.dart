import '../../../core/database/app_database.dart';
import '../../../core/sync/status_sync.dart';

/// Jadwal petugas beserta tugas, absensi, dan periodenya (gabungan data lokal).
class KonteksTugas {
  const KonteksTugas({required this.jadwal, this.tugas, this.absensi, this.periode});

  final JadwalLokalData jadwal;
  final TugasLokalData? tugas;
  final AbsensiLokalData? absensi;
  final PeriodeLokalData? periode;

  bool get sudahMasuk => absensi?.waktuMasuk != null;
  bool get sudahPulang => absensi?.waktuPulang != null;
  bool get masukTertunda => absensi?.masukTertunda ?? false;
  bool get pulangTertunda => absensi?.pulangTertunda ?? false;
  bool get jadwalAktif => jadwal.status == 'terjadwal';
  bool get periodeDibuka => periode?.status == 'dibuka';
  bool get tugasTerbuka => tugas != null && StatusTugas.bisaDiubahPetugas(tugas!.status);

  /// A-43: pencatatan hanya setelah absen masuk (online maupun tertunda).
  bool get bisaMencatat => jadwalAktif && periodeDibuka && tugasTerbuka && sudahMasuk;

  /// Alasan belum bisa mencatat (untuk pesan ke petugas); null bila bisa.
  String? get alasanTidakBisaMencatat {
    if (!jadwalAktif) return 'Jadwal ini sudah dibatalkan Admin.';
    if (tugas == null) return 'Data tugas belum tersedia. Lakukan sinkronisasi.';
    if (!periodeDibuka) return 'Periode ${periode?.kode ?? ''} sudah ditutup.';
    if (!tugasTerbuka) {
      return 'Tugas berstatus ${StatusTugas.label(tugas!.status).toLowerCase()} sehingga pencatatan terkunci.';
    }
    if (!sudahMasuk) return 'Lakukan absen masuk terlebih dahulu sebelum mencatat.';
    return null;
  }

  String get labelStatusAbsensi {
    if (absensi == null || absensi!.waktuMasuk == null) return 'Belum absen masuk';
    if (absensi!.waktuPulang == null) return masukTertunda ? 'Masuk (tertunda, perlu tinjauan)' : 'Sudah masuk';
    if (pulangTertunda || masukTertunda) return 'Selesai (tertunda, perlu tinjauan)';
    return absensi!.status == 'perlu_tinjauan' ? 'Selesai (perlu tinjauan Admin)' : 'Selesai';
  }
}
