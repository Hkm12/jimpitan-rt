import '../../../core/utils/waktu.dart';

/// A-88: absensi hanya pada tanggal tugas atau sehari sesudahnya (tugas malam melewati
/// tengah malam). [waktuServer] adalah (estimasi) waktu server.
/// Mengembalikan pesan galat, atau null bila boleh. Sama dengan `CatatAbsensiAction`.
String? periksaTanggalAbsensi({required String tanggalTugas, required DateTime waktuServer}) {
  final tanggal = tanggalWib(waktuServer);
  final batas = geserTanggal(tanggalTugas, 1);
  if (tanggal.compareTo(tanggalTugas) < 0 || tanggal.compareTo(batas) > 0) {
    return 'Absensi hanya dapat dilakukan pada tanggal tugas ($tanggalTugas) atau sehari sesudahnya.';
  }
  return null;
}
